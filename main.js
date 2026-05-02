(() => {
  const output = document.getElementById('output');
  const promptLine = document.getElementById('prompt-line');
  const input = document.getElementById('input');
  const screen = document.getElementById('screen');

  screen.classList.add('power-on');

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function append(text, cls) {
    const span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    output.appendChild(span);
    scrollToBottom();
  }

  function appendLine(text = '', cls) {
    append(text + '\n', cls);
  }

  function scrollToBottom() {
    screen.scrollTop = screen.scrollHeight;
  }

  async function typeLine(text, { delay = 12, cls } = {}) {
    const span = document.createElement('span');
    if (cls) span.className = cls;
    output.appendChild(span);
    for (const ch of text) {
      span.textContent += ch;
      scrollToBottom();
      if (delay) await sleep(delay);
    }
    output.appendChild(document.createTextNode('\n'));
    scrollToBottom();
  }

  async function dotProgress(label, dots = 12, perDot = 60, tail = 'OK', tailCls = 'ok') {
    const span = document.createElement('span');
    output.appendChild(span);
    span.textContent = label;
    for (let i = 0; i < dots; i++) {
      span.textContent += '.';
      scrollToBottom();
      await sleep(perDot);
    }
    const tailSpan = document.createElement('span');
    if (tailCls) tailSpan.className = tailCls;
    tailSpan.textContent = ' [ ' + tail + ' ]';
    output.appendChild(tailSpan);
    output.appendChild(document.createTextNode('\n'));
    scrollToBottom();
  }

  async function memoryCount() {
    const total = 8192; // KB - bumped a bit because why not
    const step = 256;
    const span = document.createElement('span');
    output.appendChild(span);
    for (let k = 0; k <= total; k += step) {
      span.textContent = `Memory Test : ${String(k).padStart(6, ' ')} KB`;
      scrollToBottom();
      await sleep(18);
      // overwrite line
      span.textContent = '';
      const fixed = `Memory Test : ${String(k).padStart(6, ' ')} KB`;
      span.textContent = fixed;
    }
    span.textContent = `Memory Test : ${String(total).padStart(6, ' ')} KB OK`;
    output.appendChild(document.createTextNode('\n'));
    scrollToBottom();
  }

  // ---- BOOT SEQUENCE -------------------------------------------------------

  async function boot() {
    await sleep(400);

    await typeLine('Award Modular BIOS v4.51PG, An Energy Star Ally', { delay: 4, cls: 'bright' });
    await typeLine('Copyright (C) 1984-94, Award Software, Inc.', { delay: 4, cls: 'dim' });
    appendLine('');
    await typeLine('PUDDY OEM BIOS - Rev 1.04   486DX2-66 / 8MB RAM', { delay: 6 });
    appendLine('');
    await sleep(150);

    await typeLine('CPU      : Intel 80486DX2 @ 66 MHz', { delay: 6 });
    await typeLine('Coproc.  : Internal FPU detected', { delay: 6 });
    await typeLine('L1 Cache : 8 KB  Write-Through', { delay: 6 });
    appendLine('');

    await memoryCount();
    appendLine('');

    await dotProgress('Detecting Primary Master   ', 14, 50, 'WD Caviar 540MB');
    await dotProgress('Detecting Primary Slave    ', 14, 50, 'None', 'dim');
    await dotProgress('Detecting Secondary Master ', 14, 50, 'MITSUMI CR-2600TE');
    await dotProgress('Detecting Secondary Slave  ', 14, 50, 'None', 'dim');
    appendLine('');
    await sleep(200);

    await typeLine('Floppy Drive A: 1.44 MB  3.5"', { delay: 5 });
    await typeLine('Floppy Drive B: None', { delay: 5, cls: 'dim' });
    await typeLine('Serial Ports  : 03F8 02F8', { delay: 5 });
    await typeLine('Parallel Port : 0378', { delay: 5 });
    appendLine('');
    await sleep(250);

    await typeLine('Press DEL to enter SETUP, ESC to skip memory test', { delay: 4, cls: 'dim' });
    appendLine('');
    await sleep(400);

    appendLine('Booting from Hard Disk ...', 'bright');
    await sleep(500);
    appendLine('');

    await typeLine('Starting PUDDY-DOS 6.22...', { delay: 8, cls: 'bright' });
    appendLine('');
    await sleep(150);

    await typeLine('HIMEM   is testing extended memory ... done.', { delay: 4 });
    await typeLine('EMM386  successfully installed.', { delay: 4 });
    await typeLine('SMARTDRV cache 2048 KB enabled.', { delay: 4 });
    await typeLine('MOUSE   driver v8.20 loaded on COM1.', { delay: 4 });
    await typeLine('SOUND   SoundBlaster 16  IRQ 5  DMA 1  Port 220h.', { delay: 4 });
    await typeLine('NETWORK packet driver bound to NE2000 at 0x300.', { delay: 4 });
    appendLine('');
    await sleep(300);

    appendLine('PUDDY-DOS Version 6.22', 'bright');
    appendLine('(C) Copyright Puddy Systems Corp 1992-1996.', 'dim');
    appendLine('');
    await sleep(250);

    appendLine('Type HELP for a list of commands.', 'dim');
    appendLine('');

    promptLine.classList.remove('hidden');
    input.focus();
  }

  // ---- FILESYSTEM (fake) ---------------------------------------------------

  const FS = {
    'README.TXT':
      'Welcome to PUDDY-DOS.\r\n' +
      'This terminal accepts a small set of commands.\r\n' +
      'Try: HELP, DIR, TYPE README.TXT, ABOUT, NEOFETCH\r\n',
    'ABOUT.TXT':
      'PUDDY is a tiny retro-terminal site.\r\n' +
      'Built with HTML, CSS and a sprinkle of JS.\r\n' +
      'No frameworks. No build step. Just vibes.\r\n',
    'CONTACT.TXT':
      'Reach out:\r\n' +
      '  github : https://github.com/chimpanze/puddy\r\n' +
      '  email  : hello@example.com\r\n',
    'PROJECTS.TXT':
      'Selected projects:\r\n' +
      '  - puddy-dos     this site\r\n' +
      '  - more-soon.exe coming online...\r\n',
    'AUTOEXEC.BAT':
      '@ECHO OFF\r\nPATH C:\\DOS;C:\\PUDDY\r\nPROMPT $P$G\r\nPUDDY.EXE\r\n',
  };

  // ---- TERMINAL ------------------------------------------------------------

  const history = [];
  let historyIdx = -1;

  const commands = {
    help() {
      return [
        'Available commands:',
        '  HELP              Show this list',
        '  DIR               List files in current directory',
        '  TYPE <file>       Display file contents',
        '  CAT <file>        Same as TYPE',
        '  CLS / CLEAR       Clear the screen',
        '  ECHO <text>       Print text',
        '  DATE              Current date/time',
        '  WHOAMI            Current user',
        '  VER               OS version',
        '  ABOUT             About this site',
        '  NEOFETCH          System summary',
        '  COLOR <name>      green | amber | white',
        '  REBOOT            Restart the machine',
        '',
        'Tip: arrow keys cycle history.',
      ].join('\n');
    },
    dir() {
      const lines = [' Volume in drive C is PUDDY', ' Directory of C:\\', ''];
      let totalBytes = 0;
      for (const [name, body] of Object.entries(FS)) {
        const size = body.length;
        totalBytes += size;
        const [base, ext] = name.split('.');
        lines.push(
          (base.padEnd(8, ' ')) + ' ' + (ext || '   ').padEnd(3, ' ') +
          '   ' + String(size).padStart(7, ' ') + '  05-02-26   9:42a'
        );
      }
      lines.push('');
      lines.push(`        ${Object.keys(FS).length} file(s)   ${totalBytes} bytes`);
      lines.push('                       540,123,456 bytes free');
      return lines.join('\n');
    },
    type(args) {
      const name = (args[0] || '').toUpperCase();
      if (!name) return { text: 'Required parameter missing', cls: 'err' };
      if (!FS[name]) return { text: `File not found - ${name}`, cls: 'err' };
      return FS[name];
    },
    cat(args) { return commands.type(args); },
    cls() { output.innerHTML = ''; return ''; },
    clear() { return commands.cls(); },
    echo(args) { return args.join(' '); },
    date() {
      const d = new Date();
      return 'Current date is ' + d.toDateString() + '\nCurrent time is ' + d.toLocaleTimeString();
    },
    whoami() { return 'GUEST@PUDDY'; },
    ver() { return 'PUDDY-DOS Version 6.22'; },
    about() { return FS['ABOUT.TXT']; },
    neofetch() {
      return [
        '       _____           ',
        '      /     \\          GUEST@PUDDY',
        '     | () () |         ----------------',
        '      \\  ^  /          OS:     PUDDY-DOS 6.22',
        '       |||||           Host:   IBM PC Compat. 486DX2',
        '       |||||           Kernel: AWARD BIOS 4.51PG',
        '                       CPU:    i486DX2 @ 66 MHz',
        '                       Memory: 8192 KB',
        '                       Disk:   540 MB IDE',
        '                       Shell:  PUDDY.EXE',
      ].join('\n');
    },
    color(args) {
      const name = (args[0] || '').toLowerCase();
      const map = {
        green:  { phosphor: '#74ff74', bright: '#c4ffc4', dim: '#3aa53a' },
        amber:  { phosphor: '#ffb454', bright: '#ffd9a0', dim: '#a06b1f' },
        white:  { phosphor: '#c8c8c8', bright: '#f4f4f4', dim: '#6e6e6e' },
        blue:   { phosphor: '#7ad6ff', bright: '#c8ecff', dim: '#3a7da5' },
      };
      if (!map[name]) return { text: 'Usage: COLOR green|amber|white|blue', cls: 'warn' };
      const c = map[name];
      document.documentElement.style.setProperty('--phosphor', c.phosphor);
      document.documentElement.style.setProperty('--phosphor-bright', c.bright);
      document.documentElement.style.setProperty('--phosphor-dim', c.dim);
      return `Phosphor set to ${name.toUpperCase()}.`;
    },
    async reboot() {
      promptLine.classList.add('hidden');
      await sleep(200);
      appendLine('');
      appendLine('System is restarting...', 'warn');
      await sleep(700);
      output.innerHTML = '';
      await boot();
      return null;
    },
  };

  // aliases
  commands.ls = commands.dir;
  commands.exit = () => 'You cannot exit. There is no spoon.';

  async function runCommand(raw) {
    const line = raw.trim();
    if (!line) { appendLine(''); return; }
    history.unshift(line);
    historyIdx = -1;

    const parts = line.split(/\s+/);
    const name = parts[0].toLowerCase();
    const args = parts.slice(1);

    const fn = commands[name];
    if (!fn) {
      appendLine(`Bad command or file name: ${parts[0]}`, 'err');
      return;
    }
    let result;
    try {
      result = await fn(args);
    } catch (e) {
      appendLine('Internal error: ' + e.message, 'err');
      return;
    }
    if (result == null) return;
    if (typeof result === 'string') {
      appendLine(result);
    } else if (result.text != null) {
      appendLine(result.text, result.cls);
    }
  }

  function commitLineToOutput(text) {
    const span = document.createElement('span');
    span.textContent = 'C:\\>' + text + '\n';
    output.appendChild(span);
  }

  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const text = input.textContent;
      input.textContent = '';
      commitLineToOutput(text);
      promptLine.classList.add('hidden');
      await runCommand(text);
      promptLine.classList.remove('hidden');
      input.focus();
      scrollToBottom();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      historyIdx = Math.min(historyIdx + 1, history.length - 1);
      input.textContent = history[historyIdx] || '';
      placeCaretEnd(input);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      historyIdx = Math.max(historyIdx - 1, -1);
      input.textContent = historyIdx === -1 ? '' : history[historyIdx];
      placeCaretEnd(input);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      commands.cls();
    }
  });

  function placeCaretEnd(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  document.addEventListener('click', () => input.focus());

  boot();
})();
