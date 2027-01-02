// RFC 5545 §3.1 recommends at most 75 octets per content line. Fold on
// Unicode code-point boundaries; the leading continuation space counts too.
function foldContentLine(line: string) {
  const encoder = new TextEncoder();
  let folded = '';
  let octets = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (octets + length > 75) {
      folded += '\r\n ';
      octets = 1;
    }
    folded += character;
    octets += length;
  }
  return folded;
}

export function serializeICalendar(lines: readonly string[]) {
  return lines.map(foldContentLine).join('\r\n') + '\r\n';
}
