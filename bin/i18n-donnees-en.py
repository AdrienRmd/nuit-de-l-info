#!/usr/bin/env python3
"""Surcouche anglaise des contenus servis (data/*.json) — idempotent.

Ajoute (ou remplace) la clé « en » de chaque élément traduit, SANS toucher
au français (source : admin, cli.php). Un élément n'est traduit que si son
texte français est celui pour lequel la traduction a été écrite (quiz et
journal : clé = texte FR exact ; énigmes/indices/produits : id + même nombre
d'options/indices) : un contenu ajouté depuis par l'admin reste en français.

Usage : i18n-donnees-en.py <dossier data/> [--verifier]
  --verifier : n'écrit rien, code 1 si une surcouche manque ou est périmée.
"""
import json, sys, os

def cle_quiz(q): return q.get('q')

QUIZ = {
 "Chaque année, le sujet national de la Nuit de l'Info est porté par…": {
  "q": "Every year, the national brief of the Nuit de l'Info comes from…",
  "opts": ["A big tech company", "A charity or a non-profit foundation", "The Ministry of Higher Education"],
  "expl": "Since 2007, the brief has been a real problem faced by a charity or foundation: oceans (Race For Water 2024), climate (2023), sea rescue (2021), student poverty (2019)…"},
 "Le plus grand danger pour la sécurité de vos comptes, c'est…": {
  "q": "The biggest threat to the security of your accounts is…",
  "opts": ["Someone hacking your home router", "Reusing the same password everywhere", "Social media"],
  "expl": "When a database leaks, attackers try your credentials everywhere: that is “credential stuffing”. One unique password per service (with a password manager) is an effective protection."},
 "Que signifie le cadenas 🔒 dans la barre d'adresse d'un navigateur ?": {
  "q": "What does the padlock 🔒 in a browser's address bar mean?",
  "opts": ["The site is safe and cannot be malicious", "The connection to the site is encrypted", "The site has been approved by the government"],
  "expl": "HTTPS guarantees encryption between you and the server — not the server's honesty! A phishing site can perfectly well have a padlock."},
 "Une « arnaque au faux support technique » commence généralement par…": {
  "q": "A “fake tech support scam” usually starts with…",
  "opts": ["A call or a pop-up announcing a virus to fix urgently", "An email from your bank showing your real balance", "A text from a directory enquiries number"],
  "expl": "Urgency (“your PC is infected, call now”) is the signature of a scam: no genuine support team contacts you that way. Hang up, close it, check for yourself."},
 "Le principe « privacy by design » (RGPD) veut dire…": {
  "q": "The “privacy by design” principle (GDPR) means…",
  "opts": ["Adding a privacy policy at the end of the project", "Building data protection in from the very first design of the app", "Encrypting every hard drive"],
  "expl": "Data protection is designed in from the very first mock-up: data minimisation, security by default…"},
}

ENIGMES = {
 "crypto": {"cat": "Crypto", "titre": "The dawn message",
  "story": "The monitoring team intercepted a message the intruder left on the server's desktop. It is short — and clearly encrypted “the old-fashioned way”.",
  "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;message_intercepte.txt</div><pre>ENGRAVED INSCRIPTION:\n\n  <span class=\"ln-warn\">LQWUXV GHWHFWH — PRW FOp : DXEH</span></pre>",
  "question": "What is the keyword (4 letters)?"},
 "websec": {"cat": "Web", "titre": "The form's back door",
  "story": "The firewall log caught the request that opened the door. The WAF recorded it “encoded” — just as it travels in a URL.",
  "question": "Decode the payload: which SQL fragment is the attacker injecting?"},
 "forensic": {"cat": "Forensics", "titre": "The silent burst",
  "story": "The charity server's access logs cover the intrusion window. One address behaved differently from the others.",
  "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;access.log (excerpt)</div><pre><span class=\"ln-mut\">23:44:02</span> <span class=\"ln-ip\">10.0.0.14</span>  GET  /             <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:46:39</span> <span class=\"ln-ip\">10.0.0.22</span>  GET  /adherer      <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:49:03</span> <span class=\"ln-ip\">10.0.0.31</span>  GET  /actualites   <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:49:41</span> <span class=\"ln-ip\">203.0.113.87</span> GET /wp-admin     <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:44</span> <span class=\"ln-ip\">203.0.113.87</span> GET /.env         <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:47</span> <span class=\"ln-ip\">203.0.113.87</span> GET /backups/     <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:52</span> <span class=\"ln-ip\">203.0.113.87</span> GET /admin        <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:50:04</span> <span class=\"ln-ip\">203.0.113.87</span> POST /login      <span class=\"ln-warn\">200</span> <span class=\"ln-ko\">&lt;!-- strange --&gt;</span>\n<span class=\"ln-mut\">23:51:18</span> <span class=\"ln-ip\">10.0.0.14</span>  GET  /             <span class=\"ln-ok\">200</span></pre>",
  "question": "What is the attacker's IP address?"},
 "network": {"cat": "Network", "titre": "The steady signal",
  "story": "The network capture shows a shady exchange: the compromised server regularly “phones home” to the outside. That is called a beacon.",
  "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;capture.pcap (excerpt)</div><pre><span class=\"ln-mut\">00:12:00.003</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:13:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:14:00.003</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:15:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:16:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span></pre>",
  "question": "Which port is the command server (C2) listening on?"},
 "reverse": {"cat": "Reverse", "titre": "The shadow script",
  "story": "In the server's temp folder, a tiny script runs in a loop. It prints nothing on screen — but it knows the next code.",
  "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;shadow.js</div><pre>(function(){\n  var _0x = \"0K_EBUA\";\n  var out = _0x.split(\"\").reverse().join(\"\");\n  while(true){ /* infinite loop: keeps the CPU busy */ }\n  console.log(out);\n})();</pre>",
  "question": "What does the variable “out” contain?"},
 "stegano": {"cat": "Investigation", "titre": "Right before your eyes",
  "story": "Last lock. The intruder hid the final code “somewhere obvious” — so obvious that nobody looks.",
  "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;note_finale.txt</div><pre><span class=\"ln-mut\">“The web has a memory: everything served</span>\n<span class=\"ln-mut\">  to the browser was handed over by the server.</span>\n<span class=\"ln-mut\">  The secret is never hidden: it is ignored.”</span></pre>",
  "question": "What is the final code (two words, one hyphen)?"},
}

REPONSES = {
 "crypto": {"hints": ["Julius Caesar encrypted his messages by shifting each letter 3 places along the alphabet.",
   "Shift each letter 3 places to the left: D→A, X→U, E→B, H→E…"],
  "expl": "A Caesar cipher (shift +3): D→A, X→U, E→B, H→E gives “AUBE” (French for dawn). Substitution ciphers fall to frequency analysis as soon as the message gets longer."},
 "websec": {"hints": ["In a URL, %27 = apostrophe ('), %20 = space, %23 = hash (#).",
   "The server-side SQL query looks like: …WHERE user='admin' OR 1=1#' AND pass=…"],
  "expl": "Decoded: admin' OR 1=1#. The apostrophe closes the string, “OR 1=1” makes the condition always true, and # comments out the rest (the password is no longer checked). Fix: prepared statements."},
 "forensic": {"hints": ["Compare how the internal addresses (10.x.x.x) behave with the others.",
   "A burst of 404s close together = someone looking for hidden pages… then finding one."],
  "expl": "203.0.113.87 fires probes (404) within seconds then succeeds with a POST /login: the classic reconnaissance → exploitation pattern. The 10.x.x.x addresses browse normally."},
 "network": {"hints": ["Legitimate traffic uses 80/443. Look for the port that should not be there.",
   "A beacon calls its master at a fixed interval — here, every 60 seconds."],
  "expl": "Port 4443: repeated connections every 60 s to a randomly named domain are the signature of a command-and-control (C2) channel. Blocking that flow cuts off the attacker."},
 "reverse": {"hints": ["Do not run the script: read it. What does split(\"\").reverse().join(\"\") do?",
   "Write “0K_EBUA” on paper and read it from right to left."],
  "expl": "The string “0K_EBUA” reversed gives “AUBE_K0”. In reverse engineering, you never run suspicious code: you analyse it (the infinite loop was the trap)."},
 "stegano": {"hints": ["The page you are reading right now is itself a document. Display its source code (Ctrl+U, or right-click → “View page source”).",
   "Look for an HTML comment — something between &lt;!-- and --&gt; — near the end of the document."],
  "expl": "The code “LUNE-NOIRE” (French for black moon) was in an HTML comment on the page, visible in the source code. Golden rule: whatever reaches the browser is public — never keep a secret client-side."},
}

PRODUITS = {
 "chaussettes": {
  "label": "High sports socks RS 100",
  "catchline": "This mostly cotton Artengo tennis sock lets you take up tennis with confidence, with a product suited to the demands of the sport.\nSold in packs of 3 pairs.",
  "description": "the beginner tennis player looking for a comfortable sock suited to their game.",
  "designedFor": "the beginner tennis player looking for a comfortable sock suited to their game.",
  "couleurs": [{"label": "black"}, {"label": "white"}, {"label": "ultra white"}, {"label": "smoky black"}],
  "niveau": ["beginner", "all levels"],
  "benefices": [
   {"label": "abrasion resistance", "valeur": "Reinforced heel and toe for extra durability."},
   {"label": "less irritation", "valeur": "Terry-loop padding on friction areas. Cotton comfort."},
   {"label": "product support", "valeur": "Shaped sock that hugs the foot. Good stretch from the elastane."}],
  "fonctionnalites": [{"titre": "Terry loops", "valeur": "Where the terry loops are, the fabric is thicker (more material at that spot), which gives you more durability and more comfort.\nOn this Artengo sports sock, you will find terry loops under the heel, under the toes and the sole of the foot."}],
  "entretien": ["Wash on a delicate cycle.", "Wash before first use."],
  "composition": "Socks: 79.0% Cotton, 1.0% Elastane, 2.0% Polyamide, 18.0% Polyester",
  "maintenance": "Wash on a delicate cycle.\nWash before first use.",
  "tests": "Before going on sale, our Artengo sports socks are tested in the lab and in the field.\nLab tests are carried out to validate the following: toxicology, UV resistance, abrasion resistance, accelerated ageing and resistance to repeated washing",
  "sports": ["badminton", "frescobol", "padel", "racquetball", "speedball", "squash"],
  "categorie": "Crew socks"},
 "velo": {
  "label": "Gravel bike SRAM Apex 1x12s, GRVL AF Beige",
  "catchline": "Looking for freedom and nature?\nIts 12-speed mechanical SRAM Apex drivetrain, 45mm-wide tyres and hydraulic disc brakes will take you safely off the beaten track.",
  "description": "Our new range of aluminium-frame gravel bikes was designed to bring you maximum comfort and enjoyment on your regular rides.",
  "designedFor": "Our new range of aluminium-frame gravel bikes was designed to bring you maximum comfort and enjoyment on your regular rides.",
  "couleurs": [{"label": "cream beige"}],
  "niveau": ["advanced"],
  "benefices": [
   {"label": "number of gears", "valeur": "SRAM APEX 12-speed drivetrain - Single 40T chainring - 11/44 cassette"},
   {"label": "braking power", "valeur": "SRAM APEX D1 hydraulic disc brakes - 160mm front and rear"},
   {"label": "efficiency", "valeur": "Aluminium wheels - Hutchinson Touareg 700x45C tyres - tubeless ready"},
   {"label": "lightness", "valeur": "Aluminium frame - Carbon fork - Complete bike weighs 10.88 kg in size M"},
   {"label": "load capacity", "valeur": "Maximum rider + luggage weight 110kg"}],
  "fonctionnalites": [
   {"titre": "THE GRAVEL AF RANGE", "valeur": "The gravel AF is the new bike we developed for your regular gravel rides and your first bikepacking adventures. If you are after fun and escape, this bike is made for you.\n\nThe geometry has been improved to make the bike more comfortable and versatile. You can fit tyres up to 50 wide (in 700!) to venture onto narrow winding trails in search of ever more thrills and freedom."},
   {"titre": "EFFICIENT, COMFORTABLE ALUMINIUM FRAME", "valeur": "The GRVL AF frame is double-butted 6061 aluminium to cut weight and sharpen its responsiveness, which makes it a particularly playful bike.\nIts geometry has been adapted for a comfortable position suited to gravel.\n\nThe frame takes tyres up to 50mm wide.\nThe frame weighs 1870g in size M."},
   {"titre": "CARBON FORK", "valeur": "The GRVL AF fork is carbon for stiffness and liveliness, with an aluminium steerer for robustness.\nThree side mounts let you fit extra bags or bottle cages to head off on an adventure.\nThe fork takes tyres up to 50mm wide.\n\nThe frame and fork are compatible with mudguards and a pannier rack."},
   {"titre": "COCKPIT: HANDLEBAR AND STEM", "valeur": "The GRVL AF handlebar is 6061 T6 aluminium, 31.8mm in diameter.\nThe 16º flare is ideal for gravel riding, keeping a comfortable position and good handling.\nHandlebar width by bike size: \nXS - 400 mm\nS - 420 mm\nM/L - 440 mm\nXL - 460 mm\nReach is 70mm and drop 130mm.\n\nThe stem is 6061 T6 aluminium 7º/-7º\nStem length by bike size:\nXS - 60 mm\nS - 70 mm\nM - 80 mm\nL - 90 mm\nXL - 100 mm"}],
  "entretien": ["After washing, wipe with a dry cloth to remove all moisture. Lubricate the drivetrain and store the bike in a cool, dry place, away from corrosive products and salty air."],
  "composition": "Frame: 100.0% Aluminium",
  "garantie": "2\nLifetime warranty on the frame, 5 years on the carbon fork, 2 years on paint and components. — After washing, wipe with a dry cloth to remove all moisture. Lubricate the drivetrain and store the bike in a cool, dry place, away from corrosive products and salty air.",
  "maintenance": "After washing, wipe with a dry cloth to remove all moisture. Lubricate the drivetrain and store the bike in a cool, dry place, away from corrosive products and salty air.",
  "tests": "To validate this gravel bike we ran many tests in labs and on roads and trails\nLAB TESTS ISO 4210 standard: LATERAL STIFFNESS, FORK FRONTAL ABSORPTION, COMFORT (GEOMETRY)\nFIELD TESTS: LONG-DURATION, GRAVEL TOURING, many rides on all",
  "sports": ["cycle touring", "gravel"],
  "categorie": "Men's bikes"},
}

JOURNAL = {
 "Recherche : les 33 défis 2026 passés en revue, un par un.": "Research: all 33 challenges of 2026 reviewed, one by one.",
 "Le socle est en ligne. Reste à lui donner une voix.": "The foundation is live. Now to give it a voice.",
 "Première relecture franche : le site parlait comme un dossier. On a coupé.": "First honest review: the site read like a report. We cut.",
 "Un back-office et une version terminal pour curl. Le contenu ne dépend plus du code.": "An admin back office and a terminal version for curl. Content no longer depends on the code.",
 "Les réponses de l'escape déménagent côté serveur. Rien ne se valide dans le navigateur.": "The escape game answers move server-side. Nothing is checked in the browser.",
}
LIGNES_MEMBRES = {"Frappart · chef d'équipe": "Frappart · team lead"}

def poser(o, en, _champs=None):
    """pose o['en'] = en ; renvoie True si changé"""
    if o.get('en') == en: return False
    o['en'] = dict(en); return True

def traiter(dossier, verifier):
    manques, ecrits = [], []
    def fichier(nom, fn):
        p = os.path.join(dossier, nom)
        if not os.path.exists(p): return
        brut = open(p, encoding='utf-8').read()
        d = json.loads(brut)
        ch = fn(d)
        if ch and not verifier:
            tmp = p + '.tmp-i18n'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(d, f, ensure_ascii=False, indent=1)
                if brut.endswith('\n'): f.write('\n')
            os.replace(tmp, p)
            ecrits.append(nom)
        elif ch: manques.append(nom)
    def quiz(d):
        ch = False
        for q in d.get('questions', []):
            en = QUIZ.get(q.get('q'))
            if en and len(en['opts']) == len(q.get('opts', [])): ch |= poser(q, en, ['q', 'opts', 'expl'])
            elif en is None and 'en' in q: q.pop('en'); ch = True
        return ch
    def enigmes(d):
        ch = False
        for e in d:
            en = ENIGMES.get(e.get('id'))
            if en: ch |= poser(e, en, ['titre', 'story', 'question'])
        return ch
    def reponses(d):
        ch = False
        for r in d:
            en = REPONSES.get(r.get('id'))
            if en and len(en['hints']) == len(r.get('hints', [])): ch |= poser(r, en, ['hints', 'expl'])
        return ch
    def produits(d):
        ch = False
        for p in d:
            en = PRODUITS.get(p.get('id'))
            if en: ch |= poser(p, en, ['label', 'catchline'])
        return ch
    def equipe(d):
        ch = False
        for j in d.get('journal', []):
            en = JOURNAL.get(j.get('texte'))
            if en: ch |= poser(j, {'texte': en}, ['texte'])
        for m in d.get('membres', []):
            en = LIGNES_MEMBRES.get(m.get('ligne'))
            if en: ch |= poser(m, {'ligne': en}, ['ligne'])
        return ch
    fichier('quiz.json', quiz); fichier('enigmes.json', enigmes); fichier('.reponses.json', reponses)
    fichier('produits.json', produits); fichier('equipe.json', equipe)
    return manques, ecrits

if __name__ == '__main__':
    if len(sys.argv) < 2: print(__doc__); sys.exit(2)
    v = '--verifier' in sys.argv
    manques, ecrits = traiter(sys.argv[1], v)
    if v:
        print('surcouches à jour' if not manques else 'à (re)poser : ' + ', '.join(manques)); sys.exit(1 if manques else 0)
    print('écrits : ' + (', '.join(ecrits) or 'rien (déjà à jour)'))
