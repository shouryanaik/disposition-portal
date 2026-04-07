// ─── Constants ───────────────────────────────────────────────────────────────

export const ANSWER_TYPES = [
  'DROPDOWN', 'OPTIONS', 'RADIO', 'TEXT', 'COMMENT', 'DATE', 'TIME',
  'PHONE_NUMBER', 'MULTISELECT_DROPDOWN', 'MULTI_OPTIONS',
];

export const ANSWER_TYPE_LABELS = {
  DROPDOWN: 'Dropdown', OPTIONS: 'Chips', RADIO: 'Radio', TEXT: 'Text',
  COMMENT: 'Comment', DATE: 'Date', TIME: 'Time', PHONE_NUMBER: 'Phone',
  MULTISELECT_DROPDOWN: 'Multi-select Dropdown', MULTI_OPTIONS: 'Multi-select Chips',
};

export const SINGLE_SELECT_TYPES = ['DROPDOWN', 'OPTIONS', 'RADIO'];
export const MULTI_SELECT_TYPES = ['MULTISELECT_DROPDOWN', 'MULTI_OPTIONS'];
export const INPUT_TYPES = ['TEXT', 'COMMENT', 'DATE', 'TIME', 'PHONE_NUMBER'];

export const TICKET_GROUPS = ['UPI', 'Personal Loan', 'BBPS', 'Internal Threads'];

// ─── UID Generators ──────────────────────────────────────────────────────────

let _c = 0;
const _ts = () => Date.now().toString(36) + (++_c).toString(36);
export const genFieldUid = () => 'f_' + _ts();
export const genRowUid = () => 'r_' + _ts();
export const genVersionId = () => 'd' + Date.now();
export const today = () => new Date().toISOString().split('T')[0];
export const nowFormatted = () => new Date().toLocaleString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: 'numeric', minute: '2-digit', hour12: true,
});

// ─── Group Configuration ─────────────────────────────────────────────────────

export const GROUP_CONFIGS = {
  'UPI': {
    requiredFields: [
      { name: 'ticket_type', label: 'Ticket Type', type: 'DROPDOWN',
        fixedOptions: ['Query', 'Request', 'Feedback', 'Complaint'], locked: true },
      { name: 'disposition', label: 'Disposition', type: 'DROPDOWN',
        dependsOn: 'ticket_type', locked: false },
      { name: 'sub_disposition', label: 'Sub disposition', type: 'DROPDOWN',
        dependsOn: 'disposition', locked: false },
    ],
    metadataFields: [
      { key: 'cat', label: 'Category', type: 'select', options: ['IER', 'DER', 'NER'], required: true },
      { key: 'desc', label: 'Description', type: 'text', required: true },
    ],
  },
  'Personal Loan': {
    requiredFields: [
      { name: 'qrfc', label: 'QRFC', type: 'DROPDOWN',
        fixedOptions: ['Query', 'Request', 'Feedback', 'Complaint'], locked: true },
      { name: 'disposition', label: 'Disposition', type: 'DROPDOWN',
        dependsOn: 'qrfc', locked: false },
      { name: 'sub_disposition', label: 'Sub disposition', type: 'DROPDOWN',
        dependsOn: 'disposition', locked: false },
    ],
    metadataFields: [
      { key: 'cat', label: 'Category', type: 'select', options: ['IER', 'DER', 'NER'], required: true },
      { key: 'desc', label: 'Description', type: 'text', required: true },
    ],
  },
  'BBPS': {
    requiredFields: [
      { name: 'ticket_type', label: 'Ticket Type', type: 'DROPDOWN',
        fixedOptions: ['Query', 'Request', 'Feedback', 'Complaint'], locked: true },
      { name: 'disposition', label: 'Disposition', type: 'DROPDOWN',
        dependsOn: 'ticket_type', locked: false },
      { name: 'sub_disposition', label: 'Sub disposition', type: 'DROPDOWN',
        dependsOn: 'disposition', locked: false },
    ],
    metadataFields: [
      { key: 'cat', label: 'Category', type: 'select', options: ['IER', 'DER', 'NER'], required: true },
      { key: 'desc', label: 'Description', type: 'text', required: true },
    ],
  },
  'Internal Threads': {
    requiredFields: [],
    metadataFields: [],
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getLinkedFields(fields) {
  const byName = new Map(fields.map(f => [f.name, f]));
  const linked = fields.filter(f => f.dependsOn !== null || fields.some(o => o.dependsOn === f.name));
  const ordered = [];
  const visited = new Set();
  function visit(f) {
    if (visited.has(f.uid)) return;
    visited.add(f.uid);
    if (f.dependsOn) {
      const parent = byName.get(f.dependsOn);
      if (parent) visit(parent);
    }
    ordered.push(f);
  }
  for (const f of linked) visit(f);
  return ordered;
}

export function getStandaloneFields(fields) {
  const linkedUids = new Set(getLinkedFields(fields).map(f => f.uid));
  return fields.filter(f => !linkedUids.has(f.uid)).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getFieldChains(fields) {
  const linked = getLinkedFields(fields);
  if (!linked.length) return [];
  const byName = new Map(linked.map(f => [f.name, f]));
  const childOf = new Map();
  for (const f of linked) {
    if (f.dependsOn && byName.has(f.dependsOn)) {
      if (!childOf.has(f.dependsOn)) childOf.set(f.dependsOn, []);
      childOf.get(f.dependsOn).push(f);
    }
  }
  const roots = linked.filter(f => !f.dependsOn || !byName.has(f.dependsOn));
  return roots.map(root => {
    const chain = [];
    const queue = [root];
    while (queue.length) {
      const cur = queue.shift();
      chain.push(cur);
      for (const child of (childOf.get(cur.name) || [])) queue.push(child);
    }
    return { root, fields: chain };
  });
}

export function getScopedSuggestions(rows, fields, fieldUid, parentValues, selectableLinked) {
  const linkedFields = selectableLinked || getLinkedFields(fields);
  const fieldIndex = linkedFields.findIndex(f => f.uid === fieldUid);
  if (fieldIndex < 0) return [];

  const values = new Set();
  for (const row of rows) {
    let match = true;
    for (let i = 0; i < fieldIndex; i++) {
      const pf = linkedFields[i];
      if ((row.cells[pf.uid] || '') !== (parentValues[pf.uid] || '')) { match = false; break; }
    }
    if (match && row.cells[fieldUid]) values.add(row.cells[fieldUid]);
  }
  return [...values].sort();
}

export function getFieldConfig(field, groupConfig) {
  if (!groupConfig?.requiredFields) return null;
  return groupConfig.requiredFields.find(rf => rf.name === field.name) || null;
}

// ─── Engine Schema Derivation ────────────────────────────────────────────────

export function deriveEngineSchema(fields, rows, groupConfig) {
  const ALL_SELECTION = [...SINGLE_SELECT_TYPES, ...MULTI_SELECT_TYPES];
  const chains = getFieldChains(fields);
  const standalone = getStandaloneFields(fields);
  const questions = [];

  if (chains.length === 0 && standalone.length === 0) return { questions: [] };

  let qCounter = 0;

  for (const chain of chains) {
    const chainFields = chain.fields;
    if (!chainFields.length) continue;

    const chainNodeMap = new Map();

    function getOrCreateNode(fieldIndex, parentPrefix) {
      const key = fieldIndex + '|' + parentPrefix;
      if (chainNodeMap.has(key)) return chainNodeMap.get(key);
      const field = chainFields[fieldIndex];
      const uid = 'q_' + field.name + '_' + (++qCounter);
      const node = {
        uid, name: field.name, label: field.label,
        sortOrder: field.sortOrder, answerType: field.type,
        mandatory: field.required !== false, options: [],
      };
      questions.push(node);
      chainNodeMap.set(key, node);
      return node;
    }

    const rootNode = getOrCreateNode(0, '');
    const rowsToProcess = rows.length > 0 ? rows : [{ uid: '_empty', cells: {}, metadata: {} }];

    for (const row of rowsToProcess) {
      let currentNode = rootNode;
      const prefixParts = [];

      for (let i = 0; i < chainFields.length; i++) {
        const field = chainFields[i];
        const cellVal = row.cells[field.uid] || '';

        if (SINGLE_SELECT_TYPES.includes(field.type)) {
          if (!cellVal) break;

          let opt = currentNode.options.find(o => o.value === cellVal);
          if (!opt) {
            opt = { uid: 'opt_' + (++qCounter), value: cellVal, nextQuestionId: null };
            currentNode.options.push(opt);
          }
          prefixParts.push(cellVal);

          if (i + 1 < chainFields.length) {
            const childNode = getOrCreateNode(i + 1, prefixParts.join('|'));
            opt.nextQuestionId = childNode.uid;
            currentNode = childNode;
          }
        } else {
          if (ALL_SELECTION.includes(field.type)) {
            const fCfg = getFieldConfig(field, groupConfig);
            const srcOpts = fCfg?.fixedOptions || field.fieldOptions || [];
            for (const v of srcOpts) {
              if (!currentNode.options.find(o => o.value === v)) {
                currentNode.options.push({ uid: 'opt_' + (++qCounter), value: v, nextQuestionId: null });
              }
            }
            if (cellVal && !currentNode.options.find(o => o.value === cellVal)) {
              currentNode.options.push({ uid: 'opt_' + (++qCounter), value: cellVal, nextQuestionId: null });
            }
          }
          if (i + 1 < chainFields.length) {
            const childNode = getOrCreateNode(i + 1, prefixParts.join('|'));
            currentNode.nextQuestionId = childNode.uid;
            currentNode = childNode;
          }
        }
      }
    }
  }

  for (const field of standalone) {
    const opts = [];
    if (ALL_SELECTION.includes(field.type)) {
      const cfg = getFieldConfig(field, groupConfig);
      if (cfg?.fixedOptions) {
        for (const v of cfg.fixedOptions) {
          opts.push({ uid: 'opt_' + (++qCounter), value: v, nextQuestionId: null });
        }
      } else if (field.fieldOptions?.length) {
        for (const v of field.fieldOptions) {
          opts.push({ uid: 'opt_' + (++qCounter), value: v, nextQuestionId: null });
        }
      } else {
        const vals = new Set();
        for (const row of rows) {
          const cell = row.cells[field.uid];
          if (cell) vals.add(cell);
        }
        for (const v of vals) {
          opts.push({ uid: 'opt_' + (++qCounter), value: v, nextQuestionId: null });
        }
      }
    }
    questions.push({
      uid: 'q_sa_' + field.name + '_' + (++qCounter),
      name: field.name, label: field.label,
      sortOrder: field.sortOrder, answerType: field.type,
      mandatory: field.required !== false, options: opts,
      nextQuestionId: null,
    });
  }

  return { questions };
}

// ─── Build default fields from GROUP_CONFIGS ─────────────────────────────────

export function buildDefaultFields(groupConfig) {
  const fields = [];
  let order = 1;
  for (const rf of (groupConfig.requiredFields || [])) {
    const depField = rf.dependsOn ? fields.find(f => f.name === rf.dependsOn) : null;
    fields.push({
      uid: genFieldUid(), name: rf.name, label: rf.label,
      type: rf.type, dependsOn: depField ? depField.name : null,
      sortOrder: order++, required: true,
    });
  }
  return fields;
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

function upiFields() {
  return [
    { uid: 'f_upi_tt', name: 'ticket_type', label: 'Ticket Type', type: 'DROPDOWN', dependsOn: null, sortOrder: 1, required: true },
    { uid: 'f_upi_disp', name: 'disposition', label: 'Disposition', type: 'DROPDOWN', dependsOn: 'ticket_type', sortOrder: 2, required: true },
    { uid: 'f_upi_sub', name: 'sub_disposition', label: 'Sub disposition', type: 'DROPDOWN', dependsOn: 'disposition', sortOrder: 3, required: true },
    { uid: 'f_upi_utr', name: 'utr', label: 'UTR', type: 'TEXT', dependsOn: null, sortOrder: 4, required: false },
    { uid: 'f_upi_aes', name: 'agent_effort_score', label: 'Agent effort score', type: 'OPTIONS', dependsOn: null, sortOrder: 5, required: true, fieldOptions: ['1', '2', '3', '4', '5'] },
    { uid: 'f_upi_grt', name: 'grievance_ticket', label: 'Grievance ticket', type: 'OPTIONS', dependsOn: null, sortOrder: 6, required: true, fieldOptions: ['Yes', 'No'] },
  ];
}

function r(uid, tt, disp, sub, cat, desc) {
  const cells = { f_upi_tt: tt, f_upi_disp: disp };
  if (sub) cells.f_upi_sub = sub;
  return { uid, cells, metadata: { cat, desc } };
}

function upiRowsV2() {
  return [
    r('r1','Query','Failed transaction','Failed - Refund not received within TAT','DER','Customer reports failed txn, refund TAT exceeded.'),
    r('r2','Query','Failed transaction','Enquiry on failed txn - Amount not debited','IER','Failed txn enquiry, no debit occurred. Immediate info.'),
    r('r3','Query','Failed transaction','Self transfer - failed but amount deducted','DER','Self-transfer failed, amount deducted. Bank TAT.'),
    r('r4','Query','Payment pending/in progress','Pending Transaction - within TAT','DER','Pending txn, within 5-day TAT.'),
    r('r5','Query','Payment pending/in progress','Deemed within TAT','DER','Deemed status, within TAT.'),
    r('r6','Query','Payment successful','P2M - successful but not reached to receiver','NER','Merchant payment successful, claims non-receipt. Cannot reverse.'),
    r('r7','Query','Payment successful','P2P - successful but not reached to receiver','NER','P2P successful, receiver claims non-receipt. Cannot reverse.'),
    r('r8','Query','Payment successful','Refund for a successful payment','NER','Customer requests refund for successful txn. Not possible.'),
    r('r9','Query','Transaction related','Enquiry on UTR','IER','Customer requests UTR number.'),
    r('r10','Query','De-registration','Steps to De-register','IER','De-registration steps enquiry.'),
    r('r11','Query','De-registration','Data Deletion','IER','Data deletion request.'),
    r('r12','Query','UPI settings/Account set up','Auto pay activation/deactivation','IER','Autopay enable/disable.'),
    r('r13','Query','Security Inquiry','Fraudulent Transaction','DER','Reported fraud, requires investigation.'),
    r('r14','Query','Suspicious activity reported','Unauthorized debit/transaction','DER','Customer reports unauthorized debit.'),
    r('r17','Request','Green channel refund','Refund For Failed Payment','DER','Green channel refund for failed payment.'),
    r('r18','Request','Green channel refund','Refund For Successful Payment P2P','NER','Refund on successful P2P. Cannot be processed.'),
    r('r19','Request','Green channel refund','Refund For Successful Payment P2M','NER','Refund on successful P2M. Cannot be processed.'),
    r('r20','Request','Failed transaction',"Failed transaction's refund - TAT breached",'DER','Refund for failed txn, TAT breached.'),
    r('r21','Request','Payment pending/in progress','Pending - TAT breached','DER','Pending txn, TAT breached.'),
    r('r22','Complaint','Bank Account Issues','Unauthorized Bank Account Activity','DER','Unauthorized bank account activity.'),
    r('r23','Query','Suspicious activity reported','Misguided Payment','NER','Customer was misguided into making a payment.'),
    r('r24','Query','Payment successful','Incorrect payment - phone number/bank/UPI ID/QR','NER','Payment to wrong recipient. Cannot reverse.'),
    r('r25','Feedback',null,null,'IER','General feedback from customer.'),
  ];
}

function upiRowsV1() {
  return upiRowsV2().map(row => ({ ...row, metadata: { cat: null, desc: row.metadata.desc } }));
}

function upiRowsV3() {
  return [
    ...upiRowsV2(),
    r('r30','Query','UPI Lite','UPI Lite transaction enquiry','IER','General enquiry about UPI Lite transactions.'),
    r('r31','Query','UPI Lite','UPI Lite transaction failed - refund enquiry','DER','UPI Lite txn failed, refund within TAT.'),
    r('r32','Query','UPI Lite','UPI Lite balance not updated','DER','UPI Lite balance discrepancy.'),
    r('r5b','Query','Payment pending/in progress','Pending within TAT - final status success','IER','Was pending, now resolved as success.'),
    r('r5c','Query','Payment pending/in progress','Pending within TAT - final status failed','DER','Was pending, now resolved as failed. Refund within TAT.'),
  ];
}

function plFields() {
  return [
    { uid: 'f_pl_tt', name: 'qrfc', label: 'QRFC', type: 'DROPDOWN', dependsOn: null, sortOrder: 1, required: true },
    { uid: 'f_pl_disp', name: 'disposition', label: 'Disposition', type: 'DROPDOWN', dependsOn: 'qrfc', sortOrder: 2, required: true },
    { uid: 'f_pl_sub', name: 'sub_disposition', label: 'Sub disposition', type: 'DROPDOWN', dependsOn: 'disposition', sortOrder: 3, required: true },
    { uid: 'f_pl_cid', name: 'customer_id', label: 'Customer ID', type: 'TEXT', dependsOn: null, sortOrder: 4, required: true },
    { uid: 'f_pl_lan', name: 'lan', label: 'LAN', type: 'TEXT', dependsOn: null, sortOrder: 5, required: true },
    { uid: 'f_pl_comments', name: 'agent_comments', label: 'Agent comments', type: 'COMMENT', dependsOn: null, sortOrder: 6, required: true },
  ];
}

function plr(uid, tt, disp, sub, cat, desc) {
  const cells = { f_pl_tt: tt, f_pl_disp: disp };
  if (sub) cells.f_pl_sub = sub;
  return { uid, cells, metadata: { cat, desc } };
}

function plRows() {
  return [
    plr('c1','Query','Offer Related','Reduce rate of interest','NER','ROI reduction request. Not possible.'),
    plr('c2','Query','Offer Related','Increase offer amount','NER','Higher offer request. System-determined.'),
    plr('c3','Query','KYC - vKYC and Permission Issues','Unable to give camera, mic permissions','IER','Device permission help for vKYC.'),
    plr('c4','Query','Foreclosure','Foreclosure amount, charges and link','IER','Foreclosure enquiry.'),
    plr('c5','Query','EMI Related','Additional Time to Pay EMI','DER','Extension on EMI deadline.'),
    plr('c6','Query','EMI Related','EMI Date Change option not available','NER','EMI date change not available.'),
    plr('c7','Query','Loan Rejected',"Customer's loan offer got rejected",'NER','Loan application rejected.'),
    plr('c8','Request','Foreclosure','Foreclosure - TAT breached','DER','Foreclosure processing exceeded TAT.'),
    plr('c9','Complaint','Collections','Rude behaviour by collection agent','DER','Collection agent rude behaviour complaint.'),
    plr('c10','Feedback',null,null,'IER','Customer feedback.'),
  ];
}

function itFields() {
  return [
    { uid: 'f_it_cat', name: 'category', label: 'Category', type: 'DROPDOWN', dependsOn: null, sortOrder: 1, required: true,
      fieldOptions: ['Bug', 'Feature Request', 'Ops Task', 'Escalation'] },
    { uid: 'f_it_sub', name: 'sub_category', label: 'Sub-category', type: 'DROPDOWN', dependsOn: 'category', sortOrder: 2, required: false },
    { uid: 'f_it_pri', name: 'priority', label: 'Priority', type: 'RADIO', dependsOn: null, sortOrder: 3, required: true,
      fieldOptions: ['P0', 'P1', 'P2', 'P3'] },
    { uid: 'f_it_tags', name: 'tags', label: 'Tags', type: 'OPTIONS', dependsOn: null, sortOrder: 4, required: false,
      fieldOptions: ['Backend', 'Frontend', 'Infra', 'Data', 'Mobile'] },
    { uid: 'f_it_own', name: 'owner_teams', label: 'Owner teams', type: 'MULTI_OPTIONS', dependsOn: null, sortOrder: 5, required: false,
      fieldOptions: ['Engineering', 'Product', 'Design', 'QA', 'Ops'] },
    { uid: 'f_it_msd', name: 'modules', label: 'Modules', type: 'MULTISELECT_DROPDOWN', dependsOn: null, sortOrder: 6, required: false,
      fieldOptions: ['Auth', 'Payments', 'Lending', 'KYC', 'Notifications', 'CRM'] },
    { uid: 'f_it_desc', name: 'description', label: 'Description', type: 'TEXT', dependsOn: null, sortOrder: 7, required: true },
    { uid: 'f_it_notes', name: 'notes', label: 'Notes', type: 'COMMENT', dependsOn: null, sortOrder: 8, required: false },
    { uid: 'f_it_due', name: 'due_date', label: 'Due date', type: 'DATE', dependsOn: null, sortOrder: 9, required: false },
    { uid: 'f_it_eta', name: 'eta_time', label: 'ETA time', type: 'TIME', dependsOn: null, sortOrder: 10, required: false },
    { uid: 'f_it_poc', name: 'poc_phone', label: 'POC phone', type: 'PHONE_NUMBER', dependsOn: null, sortOrder: 11, required: false },
  ];
}

function itRows() {
  return [
    { uid: 'it1', cells: { f_it_cat: 'Bug', f_it_sub: 'UI Glitch' }, metadata: {} },
    { uid: 'it2', cells: { f_it_cat: 'Bug', f_it_sub: 'API Error' }, metadata: {} },
    { uid: 'it3', cells: { f_it_cat: 'Feature Request', f_it_sub: 'New Integration' }, metadata: {} },
    { uid: 'it4', cells: { f_it_cat: 'Feature Request', f_it_sub: 'Enhancement' }, metadata: {} },
    { uid: 'it5', cells: { f_it_cat: 'Ops Task', f_it_sub: 'Data Fix' }, metadata: {} },
    { uid: 'it6', cells: { f_it_cat: 'Ops Task', f_it_sub: 'Config Change' }, metadata: {} },
    { uid: 'it7', cells: { f_it_cat: 'Escalation', f_it_sub: 'Customer Escalation' }, metadata: {} },
    { uid: 'it8', cells: { f_it_cat: 'Escalation', f_it_sub: 'Regulatory' }, metadata: {} },
  ];
}

export function createInitialData() {
  return {
    'UPI': [
      { id: 'v1', number: 1, status: 'published', createdAt: '2026-01-10', publishedAt: '10 Jan 2026, 3:42 PM', author: 'shourya.naik@navi.com', note: 'Initial UPI disposition setup', fields: upiFields(), rows: upiRowsV1() },
      { id: 'v2', number: 2, status: 'active', createdAt: '2026-02-15', publishedAt: '15 Feb 2026, 11:08 AM', author: 'shourya.naik@navi.com', note: 'Added IER/DER/NER categories', fields: upiFields(), rows: upiRowsV2() },
      { id: 'v3', number: 3, status: 'draft', createdAt: '2026-02-27', publishedAt: null, updatedAt: '27 Feb 2026, 2:15 PM', author: 'shourya.naik@navi.com', note: 'Adding UPI Lite dispositions, splitting pending sub-reasons', fields: upiFields(), rows: upiRowsV3() },
    ],
    'Personal Loan': [
      { id: 'cv1', number: 1, status: 'active', createdAt: '2026-01-15', publishedAt: '15 Jan 2026, 5:15 PM', author: 'shourya.naik@navi.com', note: 'Initial PL disposition setup with IER/DER/NER', fields: plFields(), rows: plRows() },
    ],
    'BBPS': [],
    'Internal Threads': [
      { id: 'it_v1', number: 1, status: 'active', createdAt: '2026-02-01', publishedAt: '1 Feb 2026, 10:00 AM', author: 'shourya.naik@navi.com', note: 'Internal threads with all field types', fields: itFields(), rows: itRows() },
    ],
  };
}

// ─── Validation ──────────────────────────────────────────────────────────────

function normalize(s) { return (s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] : 1 + Math.min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1]);
  return d[m][n];
}

export function validateVersion(version, groupConfig) {
  const issues = [];
  if (!version?.rows) return issues;
  const { rows, fields } = version;
  const linked = getLinkedFields(fields);
  const linkedUids = linked.map(f => f.uid);

  const chains = getFieldChains(fields);

  for (const chain of chains) {
    const selectableUids = chain.fields.filter(f => SINGLE_SELECT_TYPES.includes(f.type)).map(f => f.uid);
    if (!selectableUids.length) continue;
    const pathMap = new Map();
    for (const row of rows) {
      const pathKey = selectableUids.map(uid => row.cells[uid] || '').join('|');
      const allEmpty = selectableUids.every(uid => !row.cells[uid]);
      if (allEmpty) continue;
      if (pathMap.has(pathKey)) {
        issues.push({ rowUid: row.uid, type: 'block', scope: 'chain', chainRoot: chain.root.name,
          msg: 'Duplicate path: ' + selectableUids.map(uid => row.cells[uid] || '—').join(' → ') });
      }
      pathMap.set(pathKey, row);
    }
  }

  const selectableLinked = linked.filter(f => SINGLE_SELECT_TYPES.includes(f.type));
  for (const row of rows) {
    for (const field of selectableLinked) {
      const cfg = getFieldConfig(field, groupConfig);
      if (cfg?.fixedOptions && row.cells[field.uid]) {
        if (!cfg.fixedOptions.includes(row.cells[field.uid])) {
          const chain = chains.find(c => c.fields.some(f => f.uid === field.uid));
          issues.push({ rowUid: row.uid, type: 'block', scope: 'field', chainRoot: chain?.root.name,
            msg: `"${row.cells[field.uid]}" is not a valid ${field.label}` });
        }
      }
    }

    if (groupConfig?.metadataFields) {
      for (const mf of groupConfig.metadataFields) {
        if (mf.required && (!row.metadata || !row.metadata[mf.key])) {
          issues.push({ rowUid: row.uid, type: 'block', scope: 'metadata',
            msg: `Missing ${mf.label}` });
        }
      }
    }
  }

  for (let i = 0; i < rows.length; i++) {
    for (const field of selectableLinked) {
      const val = normalize(rows[i].cells[field.uid]);
      if (!val) continue;
      const chain = chains.find(c => c.fields.some(f => f.uid === field.uid));
      for (let j = i + 1; j < rows.length; j++) {
        const other = normalize(rows[j].cells[field.uid]);
        if (!other || other === val) continue;
        const dist = levenshtein(val, other);
        const maxLen = Math.max(val.length, other.length);
        if (dist > 0 && dist <= 2 && dist / maxLen < 0.15) {
          issues.push({ rowUid: rows[i].uid, type: 'warn', scope: 'field', chainRoot: chain?.root.name,
            msg: `Possible typo in ${field.label}: "${rows[i].cells[field.uid]}" vs "${rows[j].cells[field.uid]}"` });
          break;
        }
      }
    }
  }

  return issues;
}

// ─── Diff ────────────────────────────────────────────────────────────────────

export function computeRowDiff(baseRows, targetRows, linkedFieldUids, metadataKeys) {
  const baseMap = new Map(baseRows.map(r => [r.uid, r]));
  const targetMap = new Map(targetRows.map(r => [r.uid, r]));
  const pairs = [];
  const stats = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  for (const tr of targetRows) {
    const br = baseMap.get(tr.uid);
    if (!br) { stats.added++; pairs.push({ left: null, right: tr, diff: 'added', changes: {} }); continue; }
    const changes = {};
    let changed = false;
    for (const uid of linkedFieldUids) {
      if ((br.cells[uid] || '') !== (tr.cells[uid] || '')) { changes[uid] = true; changed = true; }
    }
    for (const key of metadataKeys) {
      if ((br.metadata?.[key] || '') !== (tr.metadata?.[key] || '')) { changes['meta_' + key] = true; changed = true; }
    }
    if (changed) { stats.modified++; pairs.push({ left: br, right: tr, diff: 'modified', changes }); }
    else { stats.unchanged++; pairs.push({ left: br, right: tr, diff: 'unchanged', changes: {} }); }
  }

  for (const br of baseRows) {
    if (!targetMap.has(br.uid)) { stats.removed++; pairs.push({ left: br, right: null, diff: 'removed', changes: {} }); }
  }

  const order = { modified: 0, added: 1, removed: 2, unchanged: 3 };
  pairs.sort((a, b) => order[a.diff] - order[b.diff]);
  return { pairs, stats };
}

// ─── Engine Schema Helpers (for FormPreview) ─────────────────────────────────

export function getQuestionMap(schema) {
  const map = new Map();
  for (const q of (schema?.questions || [])) map.set(q.uid, q);
  return map;
}

export function getRootQuestions(schema) {
  if (!schema?.questions?.length) return [];
  const targeted = new Set();
  for (const q of schema.questions) {
    for (const o of (q.options || [])) {
      if (o.nextQuestionId) targeted.add(o.nextQuestionId);
    }
    if (q.nextQuestionId) targeted.add(q.nextQuestionId);
  }
  return schema.questions.filter(q => !targeted.has(q.uid));
}
