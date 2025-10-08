export async function processRecordsWithAI(records) {
  // Heuristics tailored for your sheet headers: Status, Follow-up, Notes, Email 1/2
  return records.map((row, idx) => {
    const get = (k) => (row?.[k] ?? '').toString().trim();
    const status = get('Status').toLowerCase();
    const followUp = get('Follow-up').toLowerCase();
    const notes = get('Notes').toLowerCase();

    let category = 'unknown';
    if (status.includes('replied')) category = 'engaged';
    else if (status.includes('contacted')) category = 'contacted';
    else if (status.includes('bounced')) category = 'invalid';
    else if (status.includes('not conta')) category = 'not-contacted';

    let score = 50; // priority 0-100
    if (followUp.includes('pending') || followUp.includes('follow-up')) score = 80;
    if (followUp.includes('no reply')) score = 65;
    if (status.includes('replied')) score = 90;
    if (status.includes('bounced')) score = 10;

    const insights = [];
    if (notes.includes('demo')) insights.push('Requested demo');
    if (notes.includes('contract')) insights.push('Send contract');
    if (notes.includes('schedule')) insights.push('Schedule meeting');
    if (notes.includes('invalid')) insights.push('Invalid data');

    // Email sanity checks
    const email1 = get('Email 1');
    const email2 = get('Email 2');
    if (!email1 && !email2) insights.push('Missing email');

    return {
      sourceId: row.id?.toString() ?? String(idx),
      data: row, // original row preserved
      category,
      score,
      insights
    };
  });
}


