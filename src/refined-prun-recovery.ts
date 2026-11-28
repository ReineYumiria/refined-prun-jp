// This page-world resource must have no imports or application dependencies.
function restoreOwnedScripts() {
  const request = document.getElementById('refined-prun-recovery');
  const owner = request?.dataset.owner;
  if (!owner || request!.dataset.complete) {
    return;
  }
  request!.dataset.complete = 'true';
  for (const template of Array.from(document.querySelectorAll('template[data-rp-boot-owner]'))) {
    if (!(template instanceof HTMLTemplateElement) || template.dataset.rpBootOwner !== owner) {
      continue;
    }
    const original = template.previousElementSibling;
    const snapshot = template.content.firstElementChild;
    if (
      !(original instanceof HTMLScriptElement) ||
      original.dataset.rpBootOwner !== owner ||
      original.type !== 'application/x-refined-prun-paused' ||
      !(snapshot instanceof HTMLScriptElement)
    ) {
      continue;
    }
    let url: URL;
    try {
      url = new URL(snapshot.src, document.baseURI);
    } catch {
      continue;
    }
    if (url.hostname !== 'apex.prosperousuniverse.com') {
      continue;
    }
    try {
      const clone = document.createElement('script');
      for (const attribute of Array.from(snapshot.attributes)) {
        clone.setAttribute(attribute.name, attribute.value);
      }
      clone.nonce = snapshot.nonce ?? '';
      clone.async = template.dataset.async === 'true';
      original.replaceWith(clone);
      template.remove();
    } catch {
      // Failure of one owned node must not prevent restoration of the others.
      console.warn(
        'Refined PrUn JP: Could not restore a game script; reload the extension and page.',
      );
    }
  }
}

restoreOwnedScripts();
