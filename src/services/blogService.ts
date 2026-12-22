import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  query,
  where,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BlogPost } from '../types';
import { SEED_BLOG_POSTS } from '../data/blogSeedData';

const BLOGS_COLLECTION = 'blogs';

export const slugify = (title: string): string =>
  title
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);

const stripUndefined = <T extends Record<string, unknown>>(obj: T): Partial<T> => {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as Partial<T>;
};

const sortByPublishedDesc = (posts: BlogPost[]): BlogPost[] =>
  [...posts].sort(
    (a, b) => new Date(b.published_at || '').getTime() - new Date(a.published_at || '').getTime()
  );

/** Merge Firestore posts with seed posts; Firestore wins on slug clash. */
const mergeWithSeeds = (firestorePosts: BlogPost[]): BlogPost[] => {
  const firestoreSlugs = new Set(firestorePosts.map((p) => p.slug));
  const seeds = SEED_BLOG_POSTS.filter((p) => !firestoreSlugs.has(p.slug));
  return sortByPublishedDesc([...firestorePosts, ...seeds]);
};

/**
 * Published posts for the public /blog index. Falls back to the in-code
 * seed posts when Firestore is empty or unreachable, so /blog is never empty.
 */
export const fetchPublishedBlogPosts = async (): Promise<BlogPost[]> => {
  try {
    const q = query(collection(db, BLOGS_COLLECTION), where('status', '==', 'published'));
    const snapshot = await getDocs(q);
    const items: BlogPost[] = [];
    snapshot.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...(docSnap.data() as Omit<BlogPost, 'id'>) });
    });
    return mergeWithSeeds(items);
  } catch (error) {
    console.warn('Failed to load blog posts from Firestore, falling back to seed posts:', error);
    return sortByPublishedDesc(SEED_BLOG_POSTS);
  }
};

/** One published post by slug, with seed fallback. Null when not found. */
export const fetchBlogPostBySlug = async (slug: string): Promise<BlogPost | null> => {
  try {
    const q = query(
      collection(db, BLOGS_COLLECTION),
      where('slug', '==', slug),
      where('status', '==', 'published'),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const docSnap = snapshot.docs[0];
      return { id: docSnap.id, ...(docSnap.data() as Omit<BlogPost, 'id'>) };
    }
  } catch (error) {
    console.warn('Failed to load blog post from Firestore, checking seed posts:', error);
  }
  return SEED_BLOG_POSTS.find((p) => p.slug === slug) || null;
};

/**
 * All posts (drafts included) for the admin screen. Requires an admin
 * session under the Firestore rules; seed posts are merged in so they can
 * be edited (saving a seed post creates its Firestore document).
 */
export const fetchAllBlogPostsForAdmin = async (): Promise<BlogPost[]> => {
  try {
    const snapshot = await getDocs(collection(db, BLOGS_COLLECTION));
    const items: BlogPost[] = [];
    snapshot.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...(docSnap.data() as Omit<BlogPost, 'id'>) });
    });
    return mergeWithSeeds(items);
  } catch (error) {
    console.warn('Failed to load blog posts for admin, showing seed posts:', error);
    return sortByPublishedDesc(SEED_BLOG_POSTS);
  }
};

export const createBlogPostInFirestore = async (
  postData: Omit<BlogPost, 'id' | 'is_seed'>
): Promise<string> => {
  const id = 'blog-' + (postData.slug || slugify(postData.title) || Date.now());
  try {
    const now = new Date().toISOString();
    const cleanData = stripUndefined({
      ...postData,
      slug: postData.slug || slugify(postData.title),
      published_at: postData.published_at || now,
      updated_at: now
    });
    await setDoc(doc(db, BLOGS_COLLECTION, id), cleanData);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${BLOGS_COLLECTION}/${id}`);
  }
};

export const updateBlogPostInFirestore = async (
  id: string,
  postData: Partial<BlogPost>
): Promise<void> => {
  try {
    const { is_seed, ...rest } = postData;
    void is_seed;
    await updateDoc(
      doc(db, BLOGS_COLLECTION, id),
      stripUndefined({ ...rest, updated_at: new Date().toISOString() })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${BLOGS_COLLECTION}/${id}`);
  }
};

/** Create-or-update used by the admin editor (also materialises seed posts). */
export const saveBlogPostToFirestore = async (post: BlogPost): Promise<string> => {
  const { id, is_seed, ...data } = post;
  void is_seed;
  const docId = id && !id.startsWith('seed-') ? id : 'blog-' + (data.slug || slugify(data.title));
  try {
    const now = new Date().toISOString();
    await setDoc(
      doc(db, BLOGS_COLLECTION, docId),
      stripUndefined({ ...data, slug: data.slug || slugify(data.title), updated_at: now }),
      { merge: true }
    );
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${BLOGS_COLLECTION}/${docId}`);
  }
};

export const deleteBlogPostFromFirestore = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, BLOGS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${BLOGS_COLLECTION}/${id}`);
  }
};
