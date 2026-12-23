export function parsePresets(text, yaml) {
  const presets = yaml.load(text, { schema: yaml.FAILSAFE_SCHEMA });
  if (!Array.isArray(presets) || !presets.length || !presets.every(item =>
    typeof item?.name === 'string' && item.name.trim() && Array.isArray(item.tasks) &&
    item.tasks.every(task => typeof task === 'string' && task.trim()))) throw Error('Invalid preset lists.');
  return presets.map(item => ({ name: item.name.trim(), tasks: item.tasks.map(text => text.trim()) }));
}

export function uniqueName(name, lists) {
  const taken = new Set(lists.map(list => list.name.toLowerCase()));
  let result = name;
  for (let n = 2; taken.has(result.toLowerCase()); n++) result = `${name} (${n})`;
  return result;
}
