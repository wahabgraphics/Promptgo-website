import { BlogPost } from '../types';
import { INITIAL_MASTER_PROMPTS } from './initialData';

export const BLOG_CATEGORIES = [
  'Prompt Collections',
  'AI & Tech News',
  'Veo & Google Flow Guides',
  'Cinematic Prompt Techniques',
  'TikTok & Reels Growth',
  'Tool Comparisons'
];

/** Map the existing Master Prompt guide categories onto blog categories. */
const guideCategoryToBlogCategory = (category: string): string => {
  if (category === 'Cinematic') return 'Cinematic Prompt Techniques';
  return 'Prompt Collections';
};

const estimateReadTime = (text: string): string => {
  const words = text.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
};

/**
 * The 3 existing Master Prompts guides, converted into blog posts so they
 * get real /blog/:slug URLs. Free/VIP flags are preserved.
 */
const masterGuidePosts: BlogPost[] = INITIAL_MASTER_PROMPTS.map((guide) => {
  const content = [
    guide.full_guide,
    '',
    '## Universal Template (Copy-Paste)',
    '',
    '```',
    guide.universal_template,
    '```',
    ...(guide.recommended_tools && guide.recommended_tools.length > 0
      ? ['', '## Recommended Tools', '', ...guide.recommended_tools.map((t) => `- ${t}`)]
      : []),
    '',
    '## Keep Exploring',
    '',
    'Browse the full [prompt library](/) for ready-to-copy viral prompts, or read more guides on the [blog](/blog).'
  ].join('\n');

  return {
    id: `seed-${guide.id}`,
    title: guide.title,
    slug: guide.slug,
    excerpt: guide.description,
    category: guideCategoryToBlogCategory(guide.category),
    cover_image: guide.featured_image,
    content,
    author: 'AI Prompt Hub Team',
    status: 'published',
    is_premium: guide.is_premium,
    meta_title: guide.title,
    meta_description: guide.description,
    tags: [guide.category.toLowerCase(), 'ai video prompts', 'master prompt'],
    read_time: guide.read_time || estimateReadTime(content),
    published_at: guide.created_at,
    is_seed: true
  };
});

const funnyTalkingAnimalContent = `Funny talking animal videos are one of the most reliable short-form formats on TikTok, Reels, and Shorts right now. The formula is simple: a cute or expressive animal, a human job or situation, one clear joke in the first two seconds, and dialogue you can actually understand.

Below are 15 copy-paste prompts built for Veo 3, Google Flow, Kling, and Hailuo. Each one includes the scene, the camera, the exact dialogue line, and the settings that keep the result clean. Swap the animal, the job, or the punchline and you have a brand-new video.

## How to Use These Prompts

1. Copy a prompt below and paste it into Veo 3 / Google Flow (best for talking dialogue), or Kling / Hailuo for silent versions with captions added later.
2. Set the aspect ratio to **9:16** and the duration to **8 seconds** where the tool allows it.
3. Keep motion settings in the middle range (motion 4–6). Too much motion melts faces and paws.
4. Add the negative prompt at the end of this post to avoid extra legs, warped mouths, and garbled text.
5. Post with a big caption of the punchline on screen. Many viewers watch on mute.

## The 15 Prompts

### 1. French Bulldog Breaking News Anchor

\`\`\`
Realistic TV news studio, a funny French Bulldog in a charcoal suit and red tie sits at a polished anchor desk, shuffles paper notes with its paws, looks straight at camera and says in a serious news voice: "Breaking news: the treat supply is officially critical." Lower-third graphic, bright studio lighting, vertical video --ar 9:16
\`\`\`

Tip: The serious voice against the silly face is the joke. Keep the delivery deadpan.

### 2. Cat CEO Boardroom Meltdown

\`\`\`
Cinematic office scene, a fluffy orange cat in a tiny black blazer sits at the head of a glass boardroom table, slams one paw down and says in an annoyed boss voice: "Who ate my salmon? This meeting is not over until I get answers." Slow push-in camera, dramatic window light --ar 9:16
\`\`\`

Tip: Office and CEO skits travel well beyond pet audiences because everyone relates to the meeting.

### 3. Golden Retriever Weather Reporter

\`\`\`
Bright TV weather studio, a happy Golden Retriever wearing a blue blazer stands in front of a weather map, points a paw at a sun icon and says cheerfully: "Tomorrow will be perfect park weather. I checked twice." Clean broadcast lighting, vertical video --ar 9:16
\`\`\`

Tip: Change the forecast line daily and you have a repeatable series format.

### 4. Parrot Customer Support Agent

\`\`\`
Cozy call-center desk, a green parrot wearing a tiny headset looks at a computer screen, tilts its head and says in a polite support voice: "Thank you for calling. Have you tried giving me a cracker?" Soft office lighting, shallow depth of field --ar 9:16
\`\`\`

Tip: Parrots sell the talking illusion naturally, so lip-sync mistakes are far less noticeable.

### 5. Hamster Gym Coach

\`\`\`
Miniature gym set, a chubby hamster in a red sweatband stands next to a tiny dumbbell, flexes its arms and shouts like a fitness coach: "One more rep! You call that a seed? Lift it!" Energetic camera shake, bright gym lighting --ar 9:16
\`\`\`

Tip: Tiny animal plus huge motivation is a proven contrast. Keep the set miniature for scale comedy.

### 6. Owl Professor Lecture

\`\`\`
Old university lecture hall, a wise owl wearing round glasses stands at a wooden podium, taps a pointer at a chalkboard and says slowly: "Class, today we learn why humans stay up all night." Warm lamp light, cinematic depth of field --ar 9:16
\`\`\`

Tip: Slow, wise delivery makes the punchline land harder. Do not rush the line.

### 7. Raccoon Cooking Show Host

\`\`\`
Rustic kitchen studio, a raccoon in a chef hat and apron proudly presents a plate of shiny snacks to camera and says: "Today we cook five-star trash. Presentation is everything." Top-down food shots between lines, warm kitchen light --ar 9:16
\`\`\`

Tip: Food content plus animals stacks two strong niches in one video.

### 8. Penguin Airport Announcement

\`\`\`
Modern airport terminal, a penguin in a pilot uniform holds a microphone at a gate counter and announces calmly: "Flight to the South Pole is delayed. The ice is too icy." Travelers blur in the background, bright terminal lighting --ar 9:16
\`\`\`

Tip: Deadpan public-announcement formats are easy to re-skin: train station, school, supermarket.

### 9. Dog Driving Instructor

\`\`\`
Inside a small car, a calm Labrador in the passenger seat wearing sunglasses looks at the driver and says: "Brake. Brake. That was a mailbox, not a suggestion." Dashboard camera angle, daylight through the windshield --ar 9:16
\`\`\`

Tip: Reaction-style lines work even if the mouth movement is imperfect, because the face carries it.

### 10. Cat Barista Taking Orders

\`\`\`
Trendy coffee shop counter, a grey cat in a green apron holds a tiny notepad, looks up and says in a tired barista voice: "Name for the order? And no, I will not write 'Meow' again." Warm cafe lighting, steam rising from cups --ar 9:16
\`\`\`

Tip: Service-job skits invite commenters to share their own versions, which boosts comments.

### 11. Squirrel Stock Market Reporter

\`\`\`
Financial news studio, a red squirrel in a suit stands before a rising green chart, gestures excitedly and says: "Acorn prices are up forty percent. Winter is officially cancelled." Broadcast graphics, crisp studio light --ar 9:16
\`\`\`

Tip: Timely money jokes get shared. Swap acorns for whatever is trending that week.

### 12. Turtle Race Commentator

\`\`\`
Stadium sports broadcast, a turtle wearing a commentator headset leans into the microphone and whispers dramatically: "He is moving at maximum speed. History is happening in slow motion." Crowd bokeh behind, broadcast camera framing --ar 9:16
\`\`\`

Tip: Whispered sports commentary over something slow is an evergreen comedy structure.

### 13. Goat Yoga Instructor

\`\`\`
Sunny yoga studio, a calm white goat sits on a yoga mat in lotus pose, closes its eyes and says softly: "Breathe in. Breathe out. Ignore the screaming. That is just me." Soft morning light through large windows --ar 9:16
\`\`\`

Tip: Calm voice plus one absurd detail at the end is the whole joke. Protect that structure.

### 14. Mouse Movie Trailer Voice

\`\`\`
Dark cinematic trailer scene, a tiny mouse in a hero cape stands on a rooftop overlooking a city at night, deep trailer voice says: "This summer, one mouse will steal all the cheese." Dramatic orchestral mood, slow orbiting camera --ar 9:16
\`\`\`

Tip: Trailer parodies let you reuse the same format with any animal and any tiny mission.

### 15. Alpaca Influencer Unboxing

\`\`\`
Bright bedroom creator setup, a fluffy alpaca sits in front of a ring light holding a small box, gasps and says in an excited influencer voice: "Guys, you will not believe what they sent me. It is a hat. For me." Ring-light glow, vertical selfie framing --ar 9:16
\`\`\`

Tip: Influencer parody performs well because viewers instantly recognise the format.

## Negative Prompt (Paste With Every Generation)

\`\`\`
extra legs, extra paws, deformed face, warped mouth, blurry, low quality, garbled text, watermark, distorted eyes, melting fur, duplicate animal
\`\`\`

## Make It Your Own

- **Swap the job, keep the structure.** News anchor, CEO, barista, coach, and professor formats work with almost any animal.
- **Change one line, not the whole prompt.** A fresh punchline on a proven scene beats a brand-new scene every time.
- **Build a series.** Same character, same set, new line every day. Series are what turn one viral video into followers.
- **Match the voice to the face.** Serious voice on a silly animal, cute voice on a serious scene. Contrast is the comedy.

## Common Mistakes

- **Dialogue that is too long.** One line, under twelve words. Long lines break lip-sync and lose viewers.
- **No hook in the first two seconds.** Start on the face and the joke, not on an empty room.
- **Motion set too high.** Fast movement warps mouths and paws. Middle motion settings look far more real.
- **Text inside the scene.** AI text on signs and screens usually garbles. Add captions in your editor instead.
- **Posting without captions.** A large on-screen punchline saves the video for muted viewers.

## Keep Exploring

Want these prompts ready to copy with negative prompts and production settings? Browse the [prompt library](/) for free and Premium prompts, and check the [blog](/blog) for new collections and guides every week.`;

const funnyTalkingAnimalPost: BlogPost = {
  id: 'seed-funny-talking-animal-prompts',
  title: '15 Funny Talking Animal AI Video Prompts (Copy-Paste)',
  slug: 'funny-talking-animal-ai-video-prompts',
  excerpt:
    'Copy-paste 15 funny talking animal AI video prompts for Veo 3, Google Flow, Kling, and Hailuo — news anchors, cat CEOs, hamster coaches, and more, with dialogue lines, settings, and a negative prompt.',
  category: 'Prompt Collections',
  cover_image:
    'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1200&q=80',
  content: funnyTalkingAnimalContent,
  author: 'AI Prompt Hub Team',
  status: 'published',
  is_premium: false,
  meta_title: '15 Funny Talking Animal AI Video Prompts (Copy-Paste)',
  meta_description:
    '15 copy-paste funny talking animal AI video prompts for Veo 3, Google Flow, Kling & Hailuo, with dialogue lines, settings, negative prompt, and common mistakes to avoid.',
  tags: ['talking animal', 'funny ai video', 'veo 3 prompts', 'tiktok prompts', 'comedy'],
  faq: [
    {
      question: 'Which AI tool is best for talking animal videos?',
      answer:
        'Veo 3 and Google Flow are currently the strongest for spoken dialogue with lip-sync. Kling and Hailuo are great for expressive silent versions where you add captions or a voiceover in your editor.'
    },
    {
      question: 'How long should the dialogue line be?',
      answer:
        'Keep it to one short line, ideally under twelve words. Short lines lip-sync far better and land the joke inside the first few seconds, which is where viewers decide to stay or scroll.'
    },
    {
      question: 'What aspect ratio and motion settings should I use?',
      answer:
        'Use 9:16 vertical for TikTok, Reels, and Shorts. Keep motion in the middle range (around 4–6) so faces, mouths, and paws do not warp during the line.'
    },
    {
      question: 'Can I use these prompts for commercial videos?',
      answer:
        'You can use the prompts to create your own videos, but always check the commercial-use terms of the AI tool you generate with, since each platform sets its own rules for monetised content.'
    },
    {
      question: 'Why does my talking animal look fake?',
      answer:
        'The usual causes are dialogue that is too long, motion set too high, and text inside the scene. Shorten the line, lower the motion, add the negative prompt from this post, and put captions on in your editor instead of asking the AI to render text.'
    }
  ],
  read_time: estimateReadTime(funnyTalkingAnimalContent),
  published_at: '2026-12-22T10:00:00Z',
  is_seed: true
};

/**
 * Seed posts shown when the Firestore `blogs` collection is empty or
 * unreachable, and merged in (by slug) when Firestore has its own posts,
 * so /blog is never empty. Publishing a Firestore post with the same slug
 * overrides the seed version.
 */
export const SEED_BLOG_POSTS: BlogPost[] = [funnyTalkingAnimalPost, ...masterGuidePosts];
