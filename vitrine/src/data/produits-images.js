/* Visuels produits servis localement (public/produits/, WebP 640 px, ≤ 80 Ko).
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
  "https://contents.mediadecathlon.com/p2833329/k$b3389eb6940f293fbe4f558634065153/picture.jpg": 'produits/velo-4.webp',
  "https://contents.mediadecathlon.com/p2804825/k$46fecb51ed560df869feb41d988d33dd/picture.jpg": 'produits/rs500-1.webp',
  "https://contents.mediadecathlon.com/p2804831/k$336011baaf30c27367c0dfa1db28ede0/picture.jpg": 'produits/rs500-2.webp',
  "https://contents.mediadecathlon.com/p2804829/k$ae307e00945eb6ac2912c4328709c079/picture.jpg": 'produits/rs500-3.webp',
  "https://contents.mediadecathlon.com/p2804834/k$c52bba28bd7bb48842d7f6ff32f2659c/picture.jpg": 'produits/rs500-4.webp',
  "https://contents.mediadecathlon.com/p2855633/k$e70d04d6b9e3301e379eee3745e40ef0/picture.jpg": 'produits/grlvl-1.webp',
  "https://contents.mediadecathlon.com/p2855638/k$0252eb190a9d413095eda3372f5bf758/picture.jpg": 'produits/grlvl-2.webp',
  "https://contents.mediadecathlon.com/p2877378/k$568903d93cdcb9a3e22b67fd4648eb4e/picture.jpg": 'produits/grlvl-3.webp',
  "https://contents.mediadecathlon.com/p2855619/k$f0b7d7dfe06bb39ae83493668b1974b0/picture.jpg": 'produits/grlvl-4.webp',
  "https://contents.mediadecathlon.com/p3201637/k$da300623092397ca8a0754eb2f4ff922/picture.jpg": 'produits/roller-1.webp',
  "https://contents.mediadecathlon.com/p3201638/k$c1e93d67e9fcbffad6446f1318697b14/picture.jpg": 'produits/roller-2.webp',
  "https://contents.mediadecathlon.com/p3201635/k$60d1068cbbf99e72f48dfdce8932a46c/picture.jpg": 'produits/roller-3.webp',
  "https://contents.mediadecathlon.com/p3201639/k$c16d43a606a1039b89347c52bedd7053/picture.jpg": 'produits/roller-4.webp',
  "https://contents.mediadecathlon.com/p2579590/k$3a45835c60d271eed886b117a8a4c318/picture.jpg": 'produits/tente-1.webp',
  "https://contents.mediadecathlon.com/p2068557/k$1a8f6c42d878331771f606108c739293/picture.jpg": 'produits/tente-2.webp',
  "https://contents.mediadecathlon.com/p1812962/k$addddd2113b179b2cebe75eed430cd79/picture.jpg": 'produits/tente-3.webp',
  "https://contents.mediadecathlon.com/p2302841/k$5f55449c04eea06b4bd23f483fee9b6e/picture.jpg": 'produits/tente-4.webp',
  "https://contents.mediadecathlon.com/p3096265/k$bafe8536fba4ad8b2f6e383a29b629ca/picture.jpg": 'produits/sac-1.webp',
  "https://contents.mediadecathlon.com/p3078144/k$6ed9239d1194dd5f97a5ea25af83b8f3/picture.jpg": 'produits/sac-2.webp',
  "https://contents.mediadecathlon.com/p3078160/k$e1347a8d6bf872d2330e3b7ea4df8d68/picture.jpg": 'produits/sac-3.webp',
  "https://contents.mediadecathlon.com/p3096272/k$da9c3ca1df512ad3c8f6781bd1dd8369/picture.jpg": 'produits/sac-4.webp',
  "https://contents.mediadecathlon.com/p3159888/k$77c220e6380d5debbced85a644be8580/picture.jpg": 'produits/ballon-1.webp',
  "https://contents.mediadecathlon.com/p3159887/k$68a80f9896b809dc8d73dafebcbf365e/picture.jpg": 'produits/ballon-2.webp',
  "https://contents.mediadecathlon.com/p3159924/k$329e2fb1324c599810fcec0c919a8f6e/picture.jpg": 'produits/ballon-3.webp',
  "https://contents.mediadecathlon.com/p3159917/k$062aa2245ba01e5b0909306230b6cd10/picture.jpg": 'produits/ballon-4.webp',
  "https://contents.mediadecathlon.com/p3218516/k$234b0830edb13e2bb0798863354bdec6/picture.jpg": 'produits/montre-1.webp',
  "https://contents.mediadecathlon.com/p3218513/k$6226bff75bc5904abf31f68a0ff74caf/picture.jpg": 'produits/montre-2.webp',
  "https://contents.mediadecathlon.com/p3237367/k$7e4e7b9d285810d9b846abfb6782a761/picture.jpg": 'produits/montre-3.webp',
  "https://contents.mediadecathlon.com/p3219265/k$765756c99dd5638094a67dfd81469745/picture.jpg": 'produits/montre-4.webp'
}

export const imageLocale = (url) => (typeof url === 'string' && IMAGES_LOCALES[url.trim()]) || url
