export function screenshotReadme(report) {
  const sections = ['# Transcript Studio screenshots'];
  for (const capture of report.captures) {
    const name = `${capture.scenario}-${capture.theme}`;
    sections.push(`## ${capture.profile} / ${name}`, `![${name}](${capture.profile}/${name}.webp)`);
  }
  if (report.blocked.length) {
    sections.push('## Blocked scenarios');
    for (const entry of report.blocked) {
      sections.push(`- ${entry.profile} / ${entry.scenario}-${entry.theme}: ${entry.reason}`);
    }
  }
  if (report.failures.length) {
    sections.push('## Failed captures');
    for (const entry of report.failures) {
      sections.push(`- ${entry.profile} / ${entry.scenario}-${entry.theme}`);
    }
  }
  sections.push('[Capture details](report.json)');
  return `${sections.join('\n\n')}\n`;
}
