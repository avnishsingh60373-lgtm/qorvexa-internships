// Official technology logos (Devicon / Simple Icons) + Lucide icon mappings
// supplied for Qorvexa Internships (all 231 tracks).

const TECH_LOGOS = [
  { key: 'nextjs', match: /\bnext\.?js\b/i, name: 'Next.js', url: 'https://cdn.simpleicons.org/nextdotjs/000000', bg: '#ffffff' },
  { key: 'express', match: /\bexpress\b/i, name: 'Express', url: 'https://cdn.simpleicons.org/express/000000', bg: '#ffffff' },
  { key: 'react', match: /\breact\b/i, name: 'React', url: 'https://cdn.simpleicons.org/react/0088cc', bg: '#ffffff' },
  { key: 'typescript', match: /\btypescript\b/i, name: 'TypeScript', url: 'https://cdn.simpleicons.org/typescript/3178C6', bg: '#ffffff' },
  { key: 'javascript', match: /\bjavascript\b/i, name: 'JavaScript', url: 'https://cdn.simpleicons.org/javascript/F7DF1E', bg: '#111827' },
  { key: 'html5', match: /\bhtml\b/i, name: 'HTML5', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg', bg: '#ffffff' },
  { key: 'css3', match: /\bcss\b/i, name: 'CSS3', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg', bg: '#ffffff' },
  { key: 'nodejs', match: /\bnode\.?js\b|\bnode\b/i, name: 'Node.js', url: 'https://cdn.simpleicons.org/nodedotjs/339933', bg: '#ffffff' },
  { key: 'mongodb', match: /\bmongodb\b/i, name: 'MongoDB', url: 'https://cdn.simpleicons.org/mongodb/47A248', bg: '#ffffff' },
  { key: 'graphql', match: /\bgraphql\b/i, name: 'GraphQL', url: 'https://cdn.simpleicons.org/graphql/E10098', bg: '#ffffff' },
  { key: 'stripe', match: /\bstripe\b/i, name: 'Stripe', url: 'https://cdn.simpleicons.org/stripe/635BFF', bg: '#ffffff' },
  { key: 'redis', match: /\bredis\b/i, name: 'Redis', url: 'https://cdn.simpleicons.org/redis/DC382D', bg: '#ffffff' },
  { key: 'fastapi', match: /\bfastapi\b/i, name: 'FastAPI', url: 'https://cdn.simpleicons.org/fastapi/009688', bg: '#ffffff' },
  { key: 'django', match: /\bdjango\b/i, name: 'Django', url: 'https://cdn.simpleicons.org/django/092E20', bg: '#ffffff' },
  { key: 'flask', match: /\bflask\b/i, name: 'Flask', url: 'https://cdn.simpleicons.org/flask/000000', bg: '#ffffff' },
  { key: 'postgresql', match: /\bpostgresql\b|\bsql\b/i, name: 'PostgreSQL / SQL', url: 'https://cdn.simpleicons.org/postgresql/4169E1', bg: '#ffffff' },
  { key: 'pandas', match: /\bpandas\b/i, name: 'Pandas', url: 'https://cdn.simpleicons.org/pandas/150458', bg: '#ffffff' },
  { key: 'pytorch', match: /\bpytorch\b/i, name: 'PyTorch', url: 'https://cdn.simpleicons.org/pytorch/EE4C2C', bg: '#ffffff' },
  { key: 'scikitlearn', match: /\bscikit-?learn\b/i, name: 'Scikit-learn', url: 'https://cdn.simpleicons.org/scikitlearn/F7931E', bg: '#ffffff' },
  { key: 'python', match: /\bpython\b/i, name: 'Python', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg', bg: '#ffffff' },
  { key: 'spring', match: /\bspring\b/i, name: 'Spring', url: 'https://cdn.simpleicons.org/spring/6DB33F', bg: '#ffffff' },
  { key: 'java', match: /\bjava\b(?!script|fx)/i, name: 'Java', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg', bg: '#ffffff' },
  { key: 'javafx', match: /\bjavafx\b/i, name: 'Java', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg', bg: '#ffffff' },
  { key: 'cpp', match: /\bc\+\+/i, name: 'C++', url: 'https://cdn.simpleicons.org/cplusplus/00599C', bg: '#ffffff' },
  { key: 'c', match: /\bin c\b|\bc programming\b/i, name: 'C', url: 'https://cdn.simpleicons.org/c/5C6BC0', bg: '#ffffff' },
  { key: 'kubernetes', match: /\bkubernetes\b/i, name: 'Kubernetes', url: 'https://cdn.simpleicons.org/kubernetes/326CE5', bg: '#ffffff' },
  { key: 'helm', match: /\bhelm\b/i, name: 'Helm', url: 'https://cdn.simpleicons.org/helm/0F1689', bg: '#ffffff' },
  { key: 'docker', match: /\bdocker\b/i, name: 'Docker', url: 'https://cdn.simpleicons.org/docker/2496ED', bg: '#ffffff' },
  { key: 'terraform', match: /\bterraform\b/i, name: 'Terraform', url: 'https://cdn.simpleicons.org/terraform/7B42BC', bg: '#ffffff' },
  { key: 'githubactions', match: /\bgithub actions\b|\bci\/cd\b/i, name: 'GitHub Actions', url: 'https://cdn.simpleicons.org/githubactions/2088FF', bg: '#ffffff' },
  { key: 'prometheus', match: /\bprometheus\b/i, name: 'Prometheus', url: 'https://cdn.simpleicons.org/prometheus/E6522C', bg: '#ffffff' },
  { key: 'grafana', match: /\bgrafana\b/i, name: 'Grafana', url: 'https://cdn.simpleicons.org/grafana/F46800', bg: '#ffffff' },
  { key: 'nginx', match: /\bnginx\b/i, name: 'Nginx', url: 'https://cdn.simpleicons.org/nginx/009639', bg: '#ffffff' },
  { key: 'argo', match: /\bargocd\b|\bargo\b/i, name: 'ArgoCD', url: 'https://cdn.simpleicons.org/argo/EF7B4D', bg: '#ffffff' },
  { key: 'aws', match: /\baws\b|\bs3\b|\becs\b|\blambda\b/i, name: 'AWS', url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/amazonwebservices/amazonwebservices-original-wordmark.svg', bg: '#ffffff' },
  { key: 'flutter', match: /\bflutter\b/i, name: 'Flutter', url: 'https://cdn.simpleicons.org/flutter/02569B', bg: '#ffffff' },
  { key: 'kotlin', match: /\bkotlin\b|\bjetpack\b/i, name: 'Kotlin', url: 'https://cdn.simpleicons.org/kotlin/7F52FF', bg: '#ffffff' },
  { key: 'android', match: /\bandroid\b/i, name: 'Android', url: 'https://cdn.simpleicons.org/android/3DDC84', bg: '#0a1526' },
  { key: 'figma', match: /\bdesign system\b|\bwireframe\b|\bprototype\b|\bfigma\b/i, name: 'Figma', url: 'https://cdn.simpleicons.org/figma/F24E1E', bg: '#ffffff' },
];

const LUCIDE_BASE = 'https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/';

const CATEGORY_LUCIDE_DEFAULT = {
  'Web Dev': { icon: 'globe', color: '#2563EB' },
  'C/DSA': { icon: 'binary', color: '#0E7490' },
  Python: { icon: 'file-code', color: '#3776AB' },
  'Data Science': { icon: 'chart-no-axes-combined', color: '#0891B2' },
  Java: { icon: 'coffee', color: '#E76F00' },
  ML: { icon: 'brain', color: '#7C3AED' },
  'AWS/Cloud': { icon: 'cloud', color: '#D97706' },
  'Cyber Security': { icon: 'shield', color: '#DC2626' },
  Flutter: { icon: 'smartphone', color: '#027DFD' },
  Android: { icon: 'bot', color: '#16A34A' },
  'UI/UX': { icon: 'palette', color: '#DB2777' },
  'Digital Marketing': { icon: 'megaphone', color: '#EA580C' },
};

const TITLE_LUCIDE_RULES = [
  [/\b(cart|storefront|e-commerce|marketplace|pricing)\b/i, 'shopping-cart'],
  [/\b(wallet|billing|payroll|expense|invoice|budget|finance|split-bill|pricing elasticity)\b/i, 'wallet'],
  [/\b(chat|collaborative|meeting|webrtc|messaging|recommendation|chatbot)\b/i, 'messages-square'],
  [/\b(quiz|exam|solver|sudoku|backtracking)\b/i, 'list-checks'],
  [/\b(appointment|booking|timetable|scheduler|calendar|content calendar)\b/i, 'calendar-days'],
  [/\b(database|cache|trie|skip list|tokenizer|sqlite|postgresql|room db|ingestion)\b/i, 'database'],
  [/\b(graph|routing|maze|delivery driver)\b/i, 'network'],
  [/\b(tree|avl|red-black)\b/i, 'git-branch'],
  [/\b(video|podcast|course player)\b/i, 'play'],
  [/\b(image|watermark|computer vision|object detection|cnn|medical image|digit)\b/i, 'image'],
  [/\b(nlp|sentiment|fake news|traffic sign)\b/i, 'scan-search'],
  [/\b(weather)\b/i, 'cloud-sun'],
  [/\b(analytics|dashboard|monitoring|churn|cohort|attrition|attribution|funnel|forecasting|metrics|biometrics)\b/i, 'chart-no-axes-combined'],
  [/\b(api|rest|server|backend|gateway|etl|microservice|hardening)\b/i, 'server'],
  [/\b(resume|documentation|markdown|contact book|compression|notes|pdf|voice|email|report)\b/i, 'file-text'],
  [/\b(job board|applicant|attendance)\b/i, 'users'],
  [/\b(security|owasp|audit|firewall|secret|ssl|tls|csrf|xss|sql injection|malware|phishing|brute|zero-trust|fuzzing|vault|seo|cro)\b/i, 'shield'],
  [/\b(pipeline|workflow|regression|helm|gitops)\b/i, 'workflow'],
  [/\b(threading|celery|queue|layers)\b/i, 'layers'],
];

export function resolveInternshipLogos(title = '', category = '') {
  const matchedTech = [];
  const seen = new Set();

  for (const logo of TECH_LOGOS) {
    if (logo.match.test(title) && !seen.has(logo.key)) {
      seen.add(logo.key);
      matchedTech.push({
        kind: 'tech',
        name: logo.name,
        url: logo.url,
        bg: logo.bg,
      });
    }
    if (matchedTech.length >= 2) break;
  }

  if (matchedTech.length > 0) {
    return matchedTech;
  }

  const catDefault = CATEGORY_LUCIDE_DEFAULT[category] || { icon: 'globe', color: '#2563EB' };
  let iconName = catDefault.icon;
  for (const [regex, lucideIcon] of TITLE_LUCIDE_RULES) {
    if (regex.test(title)) {
      iconName = lucideIcon;
      break;
    }
  }

  return [
    {
      kind: 'lucide',
      name: title || category,
      url: `${LUCIDE_BASE}${iconName}.svg`,
      color: catDefault.color,
      bg: '#ffffff',
    },
  ];
}
