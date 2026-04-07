import { useState, useMemo, useCallback } from 'react';
import { SINGLE_SELECT_TYPES, getRootQuestions, getQuestionMap } from '../data/dispositions.js';

function hasAnswer(answer) {
  if (answer == null || answer === '') return false;
  if (Array.isArray(answer)) return answer.length > 0;
  if (typeof answer === 'string') return answer.trim().length > 0;
  return true;
}

function getNextFromQuestion(question, answer, qMap) {
  if (!hasAnswer(answer)) return null;

  if (SINGLE_SELECT_TYPES.includes(question.answerType)) {
    const selectedOption = question.options.find(o => o.uid === answer);
    if (selectedOption?.nextQuestionId) return qMap.get(selectedOption.nextQuestionId) || null;
  }

  if (question.nextQuestionId) return qMap.get(question.nextQuestionId) || null;
  return null;
}

function getVisibleQuestions(rootQuestions, answers, qMap) {
  const visible = [];

  function addQuestion(question) {
    visible.push(question);
    const answer = answers[question.uid];
    const next = getNextFromQuestion(question, answer, qMap);
    if (next) addQuestion(next);
  }

  for (const rq of rootQuestions) {
    addQuestion(rq);
  }
  return visible;
}

function clearDownstream(question, answers, qMap) {
  const cleared = { ...answers };
  const answer = cleared[question.uid];
  const next = getNextFromQuestion(question, answer, qMap);
  if (next) {
    delete cleared[next.uid];
    Object.assign(cleared, clearDownstream(next, cleared, qMap));
  }
  return cleared;
}

function MultiSelectDropdown({ wrapperCls, labelEl, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const selected = Array.isArray(value) ? value : [];
  const selectedLabels = selected.map(id => options.find(o => o.uid === id)?.value).filter(Boolean);

  function toggle(uid) {
    onChange(selected.includes(uid) ? selected.filter(id => id !== uid) : [...selected, uid]);
  }

  return (
    <div className={wrapperCls}>
      {labelEl}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="w-full border border-[#e8e8ec] rounded-lg px-3 py-2 text-[13px] text-left outline-none transition-colors focus:border-[#5b5bd6] bg-white flex items-center justify-between gap-2"
        >
          <span className={selected.length ? 'text-[#1c2024] truncate' : 'text-[#8b8d98]'}>
            {selected.length ? selectedLabels.join(', ') : 'Select...'}
          </span>
          <svg className={`w-3.5 h-3.5 text-[#8b8d98] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <div className="absolute z-20 mt-1 w-full bg-white border border-[#e8e8ec] rounded-lg shadow-lg py-1 max-h-[200px] overflow-y-auto">
              {options.map(o => {
                const checked = selected.includes(o.uid);
                return (
                  <label key={o.uid} className="flex items-center gap-2.5 px-3 py-2 hover:bg-[#f6f6f8] cursor-pointer text-[13px] text-[#1c2024]">
                    <span className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors ${checked ? 'bg-[#5b5bd6] border-[#5b5bd6]' : 'border-[#d0d0d5]'}`}>
                      {checked && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                    </span>
                    <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggle(o.uid)} />
                    {o.value}
                  </label>
                );
              })}
            </div>
          </>
        )}
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {selected.map(id => {
            const opt = options.find(o => o.uid === id);
            return opt ? (
              <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f3f0ff] text-[#5b5bd6] text-[11px] font-medium">
                {opt.value}
                <button type="button" onClick={() => toggle(id)} className="hover:text-[#e5484d] transition-colors">&times;</button>
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}

function FieldRenderer({ question, value, onChange, animateIn }) {
  const { answerType, options, label, mandatory, uid } = question;

  const wrapperCls = `form-preview-field mb-5 ${animateIn ? 'fade-in' : ''}`;

  const labelEl = (
    <label className="block text-[12px] font-medium text-[#60646c] uppercase tracking-wider mb-1.5" htmlFor={uid}>
      {label}
      {mandatory && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );

  const inputCls = 'w-full border border-[#e8e8ec] rounded-lg px-3 py-2 text-[13px] text-[#1c2024] outline-none transition-colors focus:border-[#5b5bd6] bg-white';

  switch (answerType) {
    case 'DROPDOWN':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <select className={inputCls + ' cursor-pointer'} value={value || ''} onChange={e => onChange(e.target.value || null)}>
            <option value="">Select...</option>
            {options.map(o => <option key={o.uid} value={o.uid}>{o.value}</option>)}
          </select>
        </div>
      );

    case 'OPTIONS':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <div className="flex flex-wrap gap-2">
            {options.map(o => (
              <button
                key={o.uid}
                type="button"
                onClick={() => onChange(value === o.uid ? null : o.uid)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
                  value === o.uid
                    ? 'bg-[#5b5bd6] text-white'
                    : 'bg-[#f0f0f3] text-[#60646c] hover:bg-[#e8e8ec]'
                }`}
              >
                {o.value}
              </button>
            ))}
          </div>
        </div>
      );

    case 'RADIO':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <div className="flex flex-col gap-2 mt-1">
            {options.map(o => (
              <label key={o.uid} className="flex items-center gap-2 text-[13px] text-[#1c2024] cursor-pointer">
                <input
                  type="radio"
                  name={uid}
                  checked={value === o.uid}
                  onChange={() => onChange(o.uid)}
                  className="accent-[#5b5bd6]"
                />
                {o.value}
              </label>
            ))}
          </div>
        </div>
      );

    case 'TEXT':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <input type="text" id={uid} className={inputCls} value={value || ''} onChange={e => onChange(e.target.value)} placeholder="Enter text..." />
        </div>
      );

    case 'COMMENT':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <textarea id={uid} rows={3} className={inputCls + ' resize-none'} value={value || ''} onChange={e => onChange(e.target.value)} placeholder="Enter comments..." />
        </div>
      );

    case 'DATE':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <input type="date" id={uid} className={inputCls} value={value || ''} onChange={e => onChange(e.target.value)} />
        </div>
      );

    case 'TIME':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <input type="time" id={uid} className={inputCls} value={value || ''} onChange={e => onChange(e.target.value)} />
        </div>
      );

    case 'PHONE_NUMBER':
      return (
        <div className={wrapperCls}>
          {labelEl}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8b8d98]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            <input type="tel" id={uid} className={inputCls + ' pl-8'} value={value || ''} onChange={e => onChange(e.target.value)} placeholder="Phone number..." />
          </div>
        </div>
      );

    case 'MULTISELECT_DROPDOWN':
      return <MultiSelectDropdown wrapperCls={wrapperCls} labelEl={labelEl} options={options} value={value} onChange={onChange} />;

    case 'MULTI_OPTIONS': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div className={wrapperCls}>
          {labelEl}
          <div className="flex flex-wrap gap-2">
            {options.map(o => {
              const isSelected = selected.includes(o.uid);
              return (
                <button
                  key={o.uid}
                  type="button"
                  onClick={() => {
                    onChange(isSelected ? selected.filter(id => id !== o.uid) : [...selected, o.uid]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#5b5bd6] text-white'
                      : 'bg-[#f0f0f3] text-[#60646c] hover:bg-[#e8e8ec]'
                  }`}
                >
                  {o.value}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    default:
      return (
        <div className={wrapperCls}>
          {labelEl}
          <p className="text-[12px] text-[#8b8d98] italic">Unsupported type: {answerType}</p>
        </div>
      );
  }
}

export default function FormPreview({ schema }) {
  const [answers, setAnswers] = useState({});

  const qMap = useMemo(() => getQuestionMap(schema), [schema]);
  const rootQuestions = useMemo(
    () => getRootQuestions(schema).sort((a, b) => a.sortOrder - b.sortOrder),
    [schema],
  );

  const visibleQuestions = useMemo(
    () => getVisibleQuestions(rootQuestions, answers, qMap),
    [rootQuestions, answers, qMap],
  );

  const visibleUids = useMemo(() => new Set(visibleQuestions.map(q => q.uid)), [visibleQuestions]);
  const rootUids = useMemo(() => new Set(rootQuestions.map(q => q.uid)), [rootQuestions]);

  const handleChange = useCallback((question, newValue) => {
    setAnswers(prev => {
      let next = clearDownstream(question, prev, qMap);
      if (newValue === null || newValue === '' || (Array.isArray(newValue) && newValue.length === 0)) {
        delete next[question.uid];
      } else {
        next[question.uid] = newValue;
      }
      return next;
    });
  }, [qMap]);

  const handleReset = useCallback(() => setAnswers({}), []);

  if (!schema?.questions?.length) {
    return (
      <div className="flex-1 overflow-auto bg-[#f9f9fb] border-t border-[#e8e8ec] py-8 px-4">
        <div className="max-w-[500px] mx-auto bg-white border border-[#e8e8ec] rounded-xl shadow-sm p-6">
          <p className="text-[13px] text-[#8b8d98] text-center">No fields in this schema.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-[#f9f9fb] border-t border-[#e8e8ec] py-8 px-4">
    <div className="max-w-[500px] mx-auto bg-white border border-[#e8e8ec] rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[15px] font-semibold text-[#1c2024]">Form Preview</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-[12px] font-medium text-[#5b5bd6] hover:text-[#4747b3] transition-colors"
        >
          Reset
        </button>
      </div>

      {visibleQuestions.map(q => (
        <FieldRenderer
          key={q.uid}
          question={q}
          value={answers[q.uid] ?? null}
          onChange={val => handleChange(q, val)}
          animateIn={!rootUids.has(q.uid)}
        />
      ))}
    </div>
    </div>
  );
}
