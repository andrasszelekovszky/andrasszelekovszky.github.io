// Figures end with hairline({ ... }); this keeps each one by name until a page mounts it.
window.hairline = (figure) => { (window.HLF ||= {})[figure.name] = figure; };
