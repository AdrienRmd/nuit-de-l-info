/* Visuels produits servis localement (public/produits/, WebP 640 px, < 25 Ko).
   Charte « zéro externe » + démo hors ligne : l'URL Decathlon des données
   (embarquées OU data/produits.json admin) est traduite vers sa copie locale ;
   une URL inconnue (image ajoutée via l'admin) reste distante.
   Repli : si le fichier local manque, boutique.js recharge l'URL distante. */
export const IMAGES_LOCALES = {
  "https://contents.mediadecathlon.com/p1789916/k$72113458523d23bcc008f6c2f662d1d0/picture.jpg": 'produits/chaussettes-1.webp',
  "https://contents.mediadecathlon.com/p1789917/k$1eb095420977406e495ee8aea94f603b/picture.jpg": 'produits/chaussettes-2.webp',
  "https://contents.mediadecathlon.com/p1789915/k$598e6c5b86d172a6b7e01c184deea2dd/picture.jpg": 'produits/chaussettes-3.webp',
  "https://contents.mediadecathlon.com/p1789910/k$b0caccfd12e9d74ddb780694922436da/picture.jpg": 'produits/chaussettes-4.webp',
  "https://contents.mediadecathlon.com/p2833332/k$59cd136a58efffe050be170c2b7f0cf5/picture.jpg": 'produits/velo-1.webp',
  "https://contents.mediadecathlon.com/p2833331/k$f5ef35addde65d7de48ad00880ffde2c/picture.jpg": 'produits/velo-2.webp',
  "https://contents.mediadecathlon.com/p2877357/k$67b380a41bedc86ce3468a57332bdad8/picture.jpg": 'produits/velo-3.webp',
  "https://contents.mediadecathlon.com/p2833329/k$b3389eb6940f293fbe4f558634065153/picture.jpg": 'produits/velo-4.webp'
}

export const imageLocale = (url) => (typeof url === 'string' && IMAGES_LOCALES[url.trim()]) || url
