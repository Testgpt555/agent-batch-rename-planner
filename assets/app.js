(function () {
  'use strict';
  var L = window.RenameLogic;

  var state = { files: [] };

  var els = {
    drop: document.getElementById('drop'),
    fileInput: document.getElementById('fileInput'),
    pasteList: document.getElementById('pasteList'),
    usePaste: document.getElementById('usePaste'),
    clearFiles: document.getElementById('clearFiles'),
    fileCount: document.getElementById('fileCount'),
    pattern: document.getElementById('pattern'),
    date: document.getElementById('date'),
    client: document.getElementById('client'),
    seqStart: document.getElementById('seqStart'),
    seqPad: document.getElementById('seqPad'),
    find: document.getElementById('find'),
    replace: document.getElementById('replace'),
    keepExt: document.getElementById('keepExt'),
    warnings: document.getElementById('warnings'),
    tbody: document.querySelector('#preview tbody'),
    exportSh: document.getElementById('exportSh'),
    exportPs: document.getElementById('exportPs'),
    exportCsv: document.getElementById('exportCsv')
  };

  function readOptions() {
    return {
      pattern: els.pattern.value,
      date: els.date.value,
      client: els.client.value,
      seqStart: els.seqStart.value,
      seqPad: els.seqPad.value,
      find: els.find.value,
      replace: els.replace.value,
      keepExt: els.keepExt.checked
    };
  }

  function currentAnalysis() {
    var plan = L.buildPlan(state.files, readOptions());
    return L.analyze(plan);
  }

  function render() {
    els.fileCount.textContent = state.files.length + (state.files.length === 1 ? ' file' : ' files');
    var analysis = currentAnalysis();

    if (analysis.warnings.length) {
      els.warnings.hidden = false;
      els.warnings.innerHTML = '<strong>Warnings</strong><ul>' +
        analysis.warnings.map(function (w) { return '<li>' + escapeHtml(w) + '</li>'; }).join('') +
        '</ul>';
    } else {
      els.warnings.hidden = true;
      els.warnings.innerHTML = '';
    }

    var html = '';
    for (var i = 0; i < analysis.rows.length; i++) {
      var r = analysis.rows[i];
      var cls = r.status === 'bad' ? 'status-bad' : r.status === 'warn' ? 'status-warn' : 'status-ok';
      html += '<tr>' +
        '<td>' + r.index + '</td>' +
        '<td class="mono">' + escapeHtml(r.before) + '</td>' +
        '<td class="mono">' + escapeHtml(r.after) + '</td>' +
        '<td class="' + cls + '">' + escapeHtml(r.note || 'ok') + '</td>' +
        '</tr>';
    }
    els.tbody.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setFiles(list) {
    state.files = list.slice();
    render();
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function guardExport() {
    var analysis = currentAnalysis();
    if (L.hasBlockingIssues(analysis)) {
      alert('Fix the collision or empty-name warnings before exporting.');
      return null;
    }
    return analysis.rows;
  }

  // File input / drag & drop
  els.fileInput.addEventListener('change', function () {
    var names = [];
    for (var i = 0; i < els.fileInput.files.length; i++) {
      names.push(els.fileInput.files[i].name);
    }
    setFiles(names);
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    els.drop.addEventListener(ev, function (e) {
      e.preventDefault();
      els.drop.classList.add('over');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    els.drop.addEventListener(ev, function (e) {
      e.preventDefault();
      els.drop.classList.remove('over');
    });
  });
  els.drop.addEventListener('drop', function (e) {
    var items = e.dataTransfer && e.dataTransfer.items;
    var names = [];
    if (items && items.length) {
      for (var i = 0; i < items.length; i++) {
        var entry = items[i].webkitGetAsEntry && items[i].webkitGetAsEntry();
        if (entry && entry.isFile) names.push(entry.name);
      }
    }
    if (!names.length && e.dataTransfer && e.dataTransfer.files) {
      for (var j = 0; j < e.dataTransfer.files.length; j++) {
        names.push(e.dataTransfer.files[j].name);
      }
    }
    if (names.length) setFiles(names);
  });

  els.usePaste.addEventListener('click', function () {
    var lines = els.pasteList.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    setFiles(lines);
  });

  els.clearFiles.addEventListener('click', function () {
    els.fileInput.value = '';
    setFiles([]);
  });

  // Live re-render on option changes
  ['pattern', 'date', 'client', 'seqStart', 'seqPad', 'find', 'replace', 'keepExt'].forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  els.exportSh.addEventListener('click', function () {
    var rows = guardExport();
    if (!rows) return;
    download('rename.sh', L.toShellScript(rows), 'text/x-shellscript');
  });
  els.exportPs.addEventListener('click', function () {
    var rows = guardExport();
    if (!rows) return;
    download('rename.ps1', L.toPowerShell(rows), 'text/plain');
  });
  els.exportCsv.addEventListener('click', function () {
    var rows = guardExport();
    if (!rows) return;
    download('rename-plan.csv', L.toCsv(rows), 'text/csv');
  });

  render();
})();
