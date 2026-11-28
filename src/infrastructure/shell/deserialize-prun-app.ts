// The isolated content script owns the ledger; this request carries no URLs.
// Its once-only listener accepts this request only on the injected script after handoff.
document.getElementById('refined-prun-js')?.dispatchEvent(new Event('refined-prun-resume-app'));
