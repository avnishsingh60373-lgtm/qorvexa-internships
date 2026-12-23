const CATEGORY_IMAGE_MAP = {
  'Web Dev': '/images/categories/web-dev.svg',
  Python: '/images/categories/python.svg',
  Java: '/images/categories/java.svg',
  'C/DSA': '/images/categories/c-dsa.svg',
  'Data Science': '/images/categories/data-science.svg',
  ML: '/images/categories/ml.svg',
  Flutter: '/images/categories/flutter.svg',
  Android: '/images/categories/android.svg',
  'AWS/Cloud': '/images/categories/aws-cloud.svg',
  'Cyber Security': '/images/categories/cyber-security.svg',
  'UI/UX': '/images/categories/ui-ux.svg',
  'Digital Marketing': '/images/categories/digital-marketing.svg',
};

export function getCategoryImage(category, slug = '') {
  if (slug) {
    return `/images/internships/${slug}.svg`;
  }
  return CATEGORY_IMAGE_MAP[category] || '/images/categories/web-dev.svg';
}
