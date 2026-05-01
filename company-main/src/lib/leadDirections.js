export function getLeadDirectionOptions(homePage) {
  const sections = Array.isArray(homePage?.productsSections) ? homePage.productsSections : [];

  return sections
    .map((section, index) => ({
      value: String(section?.id || section?.documentId || section?.title || `direction-${index}`),
      label: String(section?.title || '').trim(),
    }))
    .filter((option) => option.label)
    .filter((option, index, allOptions) => allOptions.findIndex((item) => item.label === option.label) === index);
}