/** Home page images copied from the Figma export (figma-exports/extracted/images, see FOUNDATION.md §4). */
export const HOME_ASSETS = {
  hero: 'assets/design/home/hero.jpg', // 388f1729cf
  aboutFeeding: 'assets/design/home/about-feeding.jpg', // 09e43f760e
  aboutMutimoon: 'assets/design/home/about-mutimoon.jpg', // 5dc01c63f9
  storyVolunteer: 'assets/design/home/story-volunteer.jpg', // 50805537be
  storyMeals: 'assets/design/home/story-meals.jpg', // fee980f3be
} as const;

export interface HomeStory {
  title: string;
  text: string;
  image: string;
  link: string | unknown[];
}

/**
 * "أثرنا معاً" story cards. They show the two latest blog posts; this static copy (from the design) is used when
 * there are no posts, and its images are the fallback for posts without a picture.
 */
export const DEFAULT_STORIES: HomeStory[] = [
  {
    title: 'خلف كل وجبة..متطوع لا يُرى',
    text: 'نروي لكم حكاية أحمد الذي يقطع يوميًا 30 كم لتوصيل الطعام للمحتاجين',
    image: HOME_ASSETS.storyVolunteer,
    link: '/blogs',
  },
  {
    title: '5000 وجبة.. في يوم واحد!',
    text: 'جهود مذهلة من مطبخ الخير وشركائنا في أحد أكبر حملاتنا.',
    image: HOME_ASSETS.storyMeals,
    link: '/blogs',
  },
];
