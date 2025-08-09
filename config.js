
export const REFERRALS = [5, 1, 1, 1, 1];
export const TIMER_STAMPS = '*/1 * * * *';
export const IMAGE_PREVIEW = 'https://i.postimg.cc/4386Dt4Z/intro-image.jpg';
export const MIN_SUMM = 1;
export const TARIFS = [
   [10, 49.999, {
      time: 24,
      discound: 1.5,
   }],
   [50, 99.999, {
      time: 168,
      discound: 1.7,
   }],
   [100, 499.999, {
      time: 336,
      discound: 2,
   }],
   [500, 999.999, {
      time: 504,
      discound: 2.5,
   }],
   [1000, 4999.999, {
      time: 672,
      discound: 3,
   }],
]
export const getTarif = (summ) => {
   if (summ < 10) return 0;

   for (let i = 0; i < TARIFS.length; i++) {
      if (summ >= TARIFS[i][0] && summ <= TARIFS[i][1]) {

         return TARIFS[i][2];
      }
   }
}