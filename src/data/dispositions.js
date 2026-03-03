export const TICKET_GROUPS = ['UPI', 'Personal Loan', 'BBPS'];
export const TICKET_TYPES = ['QUERY', 'REQUEST', 'COMPLAINT', 'FEEDBACK'];
export const CATEGORY_REQUIRED = { 'UPI': true, 'Personal Loan': true, 'BBPS': true };

export function createInitialData() {
  return {
    'UPI': [
      {
        id: 'v1', number: 1, status: 'published',
        createdAt: '2026-01-10', publishedAt: '10 Jan 2026, 3:42 PM', author: 'shourya.naik@navi.com',
        note: 'Initial UPI disposition setup',
        rows: [
          { uid:'r1', ticketType:'QUERY', reason:'Failed transaction', subReason:'Failed - Refund not received within TAT', cat:null, desc:'Customer reports failed txn, refund TAT exceeded.' },
          { uid:'r2', ticketType:'QUERY', reason:'Failed transaction', subReason:'Enquiry on failed txn - Amount not debited', cat:null, desc:'Failed txn enquiry, no debit occurred.' },
          { uid:'r3', ticketType:'QUERY', reason:'Failed transaction', subReason:'Self transfer - failed but amount deducted', cat:null, desc:'Self-transfer failed, amount deducted.' },
          { uid:'r4', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Pending Transaction - within TAT', cat:null, desc:'Pending txn, within 5-day TAT.' },
          { uid:'r5', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Deemed within TAT', cat:null, desc:'Deemed status, within TAT.' },
          { uid:'r6', ticketType:'QUERY', reason:'Payment successful', subReason:'P2M - successful but not reached to receiver', cat:null, desc:'Merchant payment successful, merchant claims non-receipt.' },
          { uid:'r7', ticketType:'QUERY', reason:'Payment successful', subReason:'P2P - successful but not reached to receiver', cat:null, desc:'P2P successful, receiver claims non-receipt.' },
          { uid:'r8', ticketType:'QUERY', reason:'Payment successful', subReason:'Refund for a successful payment', cat:null, desc:'Customer requests refund for successful txn.' },
          { uid:'r9', ticketType:'QUERY', reason:'Transaction related', subReason:'Enquiry on UTR', cat:null, desc:'Customer requests UTR number.' },
          { uid:'r10', ticketType:'QUERY', reason:'De-registration', subReason:'Steps to De-register', cat:null, desc:'De-registration steps enquiry.' },
          { uid:'r11', ticketType:'QUERY', reason:'De-registration', subReason:'Data Deletion', cat:null, desc:'Data deletion request.' },
          { uid:'r12', ticketType:'QUERY', reason:'UPI settings/Account set up', subReason:'Auto pay activation/deactivation', cat:null, desc:'Autopay enable/disable.' },
          { uid:'r13', ticketType:'QUERY', reason:'Security Inquiry', subReason:'Fraudulent Transaction', cat:null, desc:'Reported fraud.' },
          { uid:'r14', ticketType:'QUERY', reason:'Suspicious activity reported', subReason:'Unauthorized debit/transaction', cat:null, desc:'Customer reports unauthorized debit.' },
          { uid:'r15', ticketType:'QUERY', reason:'Other product', subReason:'BBPS related', cat:null, desc:'BBPS queries in UPI queue.' },
          { uid:'r16', ticketType:'QUERY', reason:'Other product', subReason:'Cashloan related', cat:null, desc:'CL queries in UPI queue.' },
          { uid:'r17', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Failed Payment', cat:null, desc:'Green channel refund for failed payment.' },
          { uid:'r18', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2P', cat:null, desc:'Refund on successful P2P.' },
          { uid:'r19', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2M', cat:null, desc:'Refund on successful P2M.' },
          { uid:'r20', ticketType:'REQUEST', reason:'Failed transaction', subReason:"Failed transaction's refund - TAT breached", cat:null, desc:'Refund for failed txn, TAT breached.' },
          { uid:'r21', ticketType:'REQUEST', reason:'Payment pending/in progress', subReason:'Pending - TAT breached', cat:null, desc:'Pending txn, TAT breached.' },
          { uid:'r22', ticketType:'COMPLAINT', reason:'Bank Account Issues', subReason:'Unauthorized Bank Account Activity', cat:null, desc:'Unauthorized bank account activity.' },
        ]
      },
      {
        id: 'v2', number: 2, status: 'active',
        createdAt: '2026-02-15', publishedAt: '15 Feb 2026, 11:08 AM', author: 'shourya.naik@navi.com',
        note: 'Added IER/DER/NER categories, removed cross-product catch-alls',
        rows: [
          { uid:'r1', ticketType:'QUERY', reason:'Failed transaction', subReason:'Failed - Refund not received within TAT', cat:'DER', desc:'Customer reports failed txn, refund TAT exceeded.' },
          { uid:'r2', ticketType:'QUERY', reason:'Failed transaction', subReason:'Enquiry on failed txn - Amount not debited', cat:'IER', desc:'Failed txn enquiry, no debit occurred. Immediate info.' },
          { uid:'r3', ticketType:'QUERY', reason:'Failed transaction', subReason:'Self transfer - failed but amount deducted', cat:'DER', desc:'Self-transfer failed, amount deducted. Bank TAT.' },
          { uid:'r4', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Pending Transaction - within TAT', cat:'DER', desc:'Pending txn, within 5-day TAT.' },
          { uid:'r5', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Deemed within TAT', cat:'DER', desc:'Deemed status, within TAT.' },
          { uid:'r6', ticketType:'QUERY', reason:'Payment successful', subReason:'P2M - successful but not reached to receiver', cat:'NER', desc:'Merchant payment successful, merchant claims non-receipt. Cannot reverse.' },
          { uid:'r7', ticketType:'QUERY', reason:'Payment successful', subReason:'P2P - successful but not reached to receiver', cat:'NER', desc:'P2P successful, receiver claims non-receipt. Cannot reverse.' },
          { uid:'r8', ticketType:'QUERY', reason:'Payment successful', subReason:'Refund for a successful payment', cat:'NER', desc:'Customer requests refund for successful txn. Not possible.' },
          { uid:'r9', ticketType:'QUERY', reason:'Transaction related', subReason:'Enquiry on UTR', cat:'IER', desc:'Customer requests UTR number.' },
          { uid:'r10', ticketType:'QUERY', reason:'De-registration', subReason:'Steps to De-register', cat:'IER', desc:'De-registration steps enquiry.' },
          { uid:'r11', ticketType:'QUERY', reason:'De-registration', subReason:'Data Deletion', cat:'IER', desc:'Data deletion request.' },
          { uid:'r12', ticketType:'QUERY', reason:'UPI settings/Account set up', subReason:'Auto pay activation/deactivation', cat:'IER', desc:'Autopay enable/disable.' },
          { uid:'r13', ticketType:'QUERY', reason:'Security Inquiry', subReason:'Fraudulent Transaction', cat:'DER', desc:'Reported fraud, requires investigation.' },
          { uid:'r14', ticketType:'QUERY', reason:'Suspicious activity reported', subReason:'Unauthorized debit/transaction', cat:'DER', desc:'Customer reports unauthorized debit.' },
          { uid:'r17', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Failed Payment', cat:'DER', desc:'Green channel refund for failed payment.' },
          { uid:'r18', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2P', cat:'NER', desc:'Refund on successful P2P. Cannot be processed.' },
          { uid:'r19', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2M', cat:'NER', desc:'Refund on successful P2M. Cannot be processed.' },
          { uid:'r20', ticketType:'REQUEST', reason:'Failed transaction', subReason:"Failed transaction's refund - TAT breached", cat:'DER', desc:'Refund for failed txn, TAT breached.' },
          { uid:'r21', ticketType:'REQUEST', reason:'Payment pending/in progress', subReason:'Pending - TAT breached', cat:'DER', desc:'Pending txn, TAT breached.' },
          { uid:'r22', ticketType:'COMPLAINT', reason:'Bank Account Issues', subReason:'Unauthorized Bank Account Activity', cat:'DER', desc:'Unauthorized bank account activity.' },
          { uid:'r23', ticketType:'QUERY', reason:'Suspicious activity reported', subReason:'Misguided Payment', cat:'NER', desc:'Customer was misguided into making a payment.' },
          { uid:'r24', ticketType:'QUERY', reason:'Payment successful', subReason:'Incorrect payment - phone number/bank/UPI ID/QR', cat:'NER', desc:'Payment to wrong recipient. Cannot reverse.' },
        ]
      },
      {
        id: 'v3', number: 3, status: 'draft',
        createdAt: '2026-02-27', publishedAt: null, updatedAt: '27 Feb 2026, 2:15 PM', author: 'shourya.naik@navi.com',
        note: 'Adding UPI Lite dispositions, splitting pending sub-reasons',
        rows: [
          { uid:'r1', ticketType:'QUERY', reason:'Failed transaction', subReason:'Failed - Refund not received within TAT', cat:'DER', desc:'Customer reports failed txn, refund TAT exceeded.' },
          { uid:'r2', ticketType:'QUERY', reason:'Failed transaction', subReason:'Enquiry on failed txn - Amount not debited', cat:'IER', desc:'Failed txn enquiry, no debit occurred. Immediate info.' },
          { uid:'r3', ticketType:'QUERY', reason:'Failed transaction', subReason:'Self transfer - failed but amount deducted', cat:'DER', desc:'Self-transfer failed, amount deducted. Bank TAT.' },
          { uid:'r4', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Pending Transaction - within TAT', cat:'DER', desc:'Pending txn, within 5-day TAT.' },
          { uid:'r5', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Deemed within TAT', cat:'DER', desc:'Deemed status, within TAT.' },
          { uid:'r5b', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Pending within TAT - final status success', cat:'IER', desc:'Was pending, now resolved as success.' },
          { uid:'r5c', ticketType:'QUERY', reason:'Payment pending/in progress', subReason:'Pending within TAT - final status failed', cat:'DER', desc:'Was pending, now resolved as failed. Refund within TAT.' },
          { uid:'r6', ticketType:'QUERY', reason:'Payment successful', subReason:'P2M - successful but not reached to receiver', cat:'NER', desc:'Merchant payment successful, merchant claims non-receipt. Cannot reverse.' },
          { uid:'r7', ticketType:'QUERY', reason:'Payment successful', subReason:'P2P - successful but not reached to receiver', cat:'NER', desc:'P2P successful, receiver claims non-receipt. Cannot reverse.' },
          { uid:'r8', ticketType:'QUERY', reason:'Payment successful', subReason:'Refund for a successful payment', cat:'NER', desc:'Customer requests refund for successful txn. Not possible.' },
          { uid:'r9', ticketType:'QUERY', reason:'Transaction related', subReason:'Enquiry on UTR', cat:'IER', desc:'Customer requests UTR number.' },
          { uid:'r10', ticketType:'QUERY', reason:'De-registration', subReason:'Steps to De-register', cat:'IER', desc:'De-registration steps enquiry.' },
          { uid:'r11', ticketType:'QUERY', reason:'De-registration', subReason:'Data Deletion', cat:'IER', desc:'Data deletion request.' },
          { uid:'r12', ticketType:'QUERY', reason:'UPI settings/Account set up', subReason:'Auto pay activation/deactivation', cat:'IER', desc:'Autopay enable/disable.' },
          { uid:'r13', ticketType:'QUERY', reason:'Security Inquiry', subReason:'Fraudulent Transaction', cat:'DER', desc:'Reported fraud, requires investigation.' },
          { uid:'r14', ticketType:'QUERY', reason:'Suspicious activity reported', subReason:'Unauthorized debit/transaction', cat:'DER', desc:'Customer reports unauthorized debit.' },
          { uid:'r17', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Failed Payment', cat:'DER', desc:'Green channel refund for failed payment.' },
          { uid:'r18', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2P', cat:'NER', desc:'Refund on successful P2P. Cannot be processed.' },
          { uid:'r19', ticketType:'REQUEST', reason:'Green channel refund', subReason:'Refund For Successful Payment P2M', cat:'NER', desc:'Refund on successful P2M. Cannot be processed.' },
          { uid:'r20', ticketType:'REQUEST', reason:'Failed transaction', subReason:"Failed transaction's refund - TAT breached", cat:'DER', desc:'Refund for failed txn, TAT breached.' },
          { uid:'r21', ticketType:'REQUEST', reason:'Payment pending/in progress', subReason:'Pending - TAT breached', cat:'DER', desc:'Pending txn, TAT breached.' },
          { uid:'r22', ticketType:'COMPLAINT', reason:'Bank Account Issues', subReason:'Unauthorized Bank Account Activity', cat:'DER', desc:'Unauthorized bank account activity.' },
          { uid:'r23', ticketType:'QUERY', reason:'Suspicious activity reported', subReason:'Misguided Payment', cat:'NER', desc:'Customer was misguided into making a payment.' },
          { uid:'r24', ticketType:'QUERY', reason:'Payment successful', subReason:'Incorrect payment - phone number/bank/UPI ID/QR', cat:'NER', desc:'Payment to wrong recipient. Cannot reverse.' },
          { uid:'r30', ticketType:'QUERY', reason:'UPI Lite', subReason:'UPI Lite transaction enquiry', cat:'IER', desc:'General enquiry about UPI Lite transactions.' },
          { uid:'r31', ticketType:'QUERY', reason:'UPI Lite', subReason:'UPI Lite transaction failed - refund enquiry', cat:'DER', desc:'UPI Lite txn failed, refund within TAT.' },
          { uid:'r32', ticketType:'QUERY', reason:'UPI Lite', subReason:'UPI Lite balance not updated', cat:'DER', desc:'UPI Lite balance discrepancy.' },
        ]
      }
    ],
    'Personal Loan': [
      {
        id: 'cv1', number: 1, status: 'active',
        createdAt: '2026-01-15', publishedAt: '15 Jan 2026, 5:15 PM', author: 'shourya.naik@navi.com',
        note: 'Initial Personal Loan disposition setup with IER/DER/NER',
        rows: [
          { uid:'c1', ticketType:'QUERY', reason:'Offer Related', subReason:'Reduce rate of interest', cat:'NER', desc:'ROI reduction request. Not possible.' },
          { uid:'c2', ticketType:'QUERY', reason:'Offer Related', subReason:'Increase offer amount', cat:'NER', desc:'Higher offer request. System-determined.' },
          { uid:'c3', ticketType:'QUERY', reason:'KYC - vKYC and Permission Issues', subReason:'Unable to give camera, mic permissions', cat:'IER', desc:'Device permission help for vKYC.' },
          { uid:'c4', ticketType:'QUERY', reason:'Foreclosure', subReason:'Foreclosure amount, charges and link', cat:'IER', desc:'Foreclosure enquiry.' },
          { uid:'c5', ticketType:'QUERY', reason:'EMI Related', subReason:'Additional Time to Pay EMI', cat:'DER', desc:'Extension on EMI deadline.' },
          { uid:'c6', ticketType:'QUERY', reason:'EMI Related', subReason:'EMI Date Change option not available', cat:'NER', desc:'EMI date change not available.' },
          { uid:'c7', ticketType:'QUERY', reason:'Loan Rejected', subReason:"Customer's loan offer got rejected", cat:'NER', desc:'Loan application rejected.' },
        ]
      }
    ],
    'BBPS': []
  };
}

export function genUid() {
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

export function today() {
  return new Date().toISOString().split('T')[0];
}

export function nowFormatted() {
  return new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

function normalize(s) {
  return (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] : 1 + Math.min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1]);
  return d[m][n];
}

export function checkDuplicates(rows, excludeUid, ticketType, reason, subReason) {
  if (!reason || !subReason) return {};
  const nType = normalize(ticketType);
  const nReason = normalize(reason);
  const nSub = normalize(subReason);

  for (const r of rows) {
    if (r.uid === excludeUid) continue;
    if (normalize(r.ticketType) === nType && normalize(r.reason) === nReason && normalize(r.subReason) === nSub) {
      return { block: true, reason: 'Identical row exists: ' + r.ticketType + ' → ' + r.reason + ' → ' + r.subReason };
    }
  }
  for (const r of rows) {
    if (r.uid === excludeUid) continue;
    if (normalize(r.ticketType) === nType && normalize(r.reason) !== nReason && normalize(r.subReason) === nSub) {
      return { warn: true, reason: 'Same sub-reason exists under "' + r.reason + '"' };
    }
  }
  for (const r of rows) {
    if (r.uid === excludeUid) continue;
    if (normalize(r.ticketType) !== nType) continue;
    const nrOther = normalize(r.reason);
    if (nReason && nrOther && nrOther !== nReason) {
      const dist = levenshtein(nrOther, nReason);
      const maxLen = Math.max(nrOther.length, nReason.length);
      if (dist > 0 && dist <= 3 && dist / maxLen < 0.15) {
        return { warn: true, reason: 'Possible typo — similar to reason "' + r.reason + '"' };
      }
    }
  }
  for (const r of rows) {
    if (r.uid === excludeUid) continue;
    if (normalize(r.ticketType) !== nType) continue;
    const nsOther = normalize(r.subReason);
    if (nSub && nsOther && nsOther !== nSub) {
      const dist = levenshtein(nsOther, nSub);
      const maxLen = Math.max(nsOther.length, nSub.length);
      if (dist > 0 && dist <= 3 && dist / maxLen < 0.15) {
        return { warn: true, reason: 'Possible typo — similar to "' + r.subReason + '" under "' + r.reason + '"' };
      }
    }
  }
  return {};
}

export function validateRows(rows, group) {
  const issues = {};
  for (const r of rows) {
    if (!r.reason || !r.subReason) {
      issues[r.uid] = { type: 'block', msg: 'Missing reason or sub-reason' };
      continue;
    }
    const result = checkDuplicates(rows, r.uid, r.ticketType, r.reason, r.subReason);
    if (result.block) {
      issues[r.uid] = { type: 'block', msg: result.reason };
    } else if (result.warn) {
      issues[r.uid] = { type: 'warn', msg: result.reason };
    }
    if (CATEGORY_REQUIRED[group] && !r.cat) {
      if (!issues[r.uid] || issues[r.uid].type !== 'block') {
        issues[r.uid] = { type: 'block', msg: 'IER/DER/NER category is required' };
      }
    }
  }
  return issues;
}

export function computeDiff(baseRows, targetRows) {
  const baseMap = new Map(baseRows.map(r => [r.uid, r]));
  const targetMap = new Map(targetRows.map(r => [r.uid, r]));
  const fields = ['ticketType', 'reason', 'subReason', 'cat', 'desc'];
  const pairs = [];
  const processedUids = new Set();
  const stats = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  for (const tr of targetRows) {
    const br = baseMap.get(tr.uid);
    if (br) {
      processedUids.add(tr.uid);
      const changes = {};
      let changed = false;
      for (const f of fields) {
        if ((br[f] || '') !== (tr[f] || '')) { changes[f] = true; changed = true; }
      }
      const diff = changed ? 'modified' : 'unchanged';
      stats[diff]++;
      pairs.push({ left: br, right: tr, diff, changes });
    } else {
      stats.added++;
      pairs.push({ left: null, right: tr, diff: 'added', changes: {} });
    }
  }
  for (const br of baseRows) {
    if (!processedUids.has(br.uid) && !targetMap.has(br.uid)) {
      stats.removed++;
      pairs.push({ left: br, right: null, diff: 'removed', changes: {} });
    }
  }

  const order = { modified: 0, added: 1, removed: 2, unchanged: 3 };
  pairs.sort((a, b) => order[a.diff] - order[b.diff]);

  return { pairs, stats };
}
