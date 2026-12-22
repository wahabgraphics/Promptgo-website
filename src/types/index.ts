export interface PromptItem {
  id: string;
  title: string;
  category: string;
  thumbnail_url: string;
  video_url?: string;
  prompt_text: string;
  is_premium: boolean;
  views_count: string;
  created_at: string;
  negative_prompt?: string;
  aspect_ratio?: '9:16' | '16:9' | '1:1';
  model_recommended?: string;
  tags?: string[];
  author_id?: string;
  author_email?: string;
}

export interface MasterPromptGuide {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  featured_image: string;
  full_guide: string;
  universal_template: string;
  workflow_steps?: string[];
  recommended_tools?: string[];
  is_premium: boolean;
  views_count?: string;
  read_time?: string;
  created_at: string;
}

export interface BlogFaq {
  question: string;
  answer: string;
}

export type BlogStatus = 'draft' | 'published';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  cover_image: string;
  /** Markdown content (rendered safely, raw HTML is not executed). */
  content: string;
  author: string;
  status: BlogStatus;
  is_premium: boolean;
  meta_title?: string;
  meta_description?: string;
  /** Target SEO keyword chosen in the admin editor (optional). */
  focusKeyword?: string;
  /** Show Adsterra ads on this post (set in the blog editor). */
  adsEnabled?: boolean;
  /**
   * Admin-pasted Adsterra banner/native snippet for this post.
   * Rendered in isolated iframes at [[adsterra]] markers in content,
   * or once at the end of the article when there is no marker.
   */
  adCode?: string;
  tags?: string[];
  faq?: BlogFaq[];
  read_time?: string;
  views?: number;
  published_at: string;
  updated_at?: string;
  /** True when this post comes from the in-code seed fallback, not Firestore. */
  is_seed?: boolean;
}

export type UserRole = 'guest' | 'free' | 'subscriber' | 'admin';

export type SubscriptionStatus = 'active' | 'inactive' | 'pending';

export type PaymentMethod = 'JazzCash' | 'Easypaisa' | 'Bank Transfer';

export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequest {
  id: string;
  userId: string;
  userEmail: string;
  trxId: string;
  screenshotUrl: string;
  paymentMethod?: PaymentMethod;
  status: PaymentRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface UserSubscription {
  uid: string;
  email: string;
  display_name: string;
  photo_url?: string;
  subscriptionStatus: SubscriptionStatus;
  is_premium: boolean;
  role?: 'user' | 'admin';
  premium_until?: string;
  stripe_customer_id?: string;
  saved_prompt_ids?: string[];
  plan?: 'monthly' | 'yearly' | 'lifetime';
}

export interface AITool {
  name: string;
  category: 'Video Generation' | 'Image Generation' | 'Voice & Audio' | 'Upscaling';
  description: string;
  bestFor: string;
  url: string;
  badge?: string;
  logoUrl: string;
}