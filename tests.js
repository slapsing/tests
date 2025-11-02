(() => {
    'use strict';

    const $ = (sel) => document.querySelector(sel);
    const logRoot = () => $('#log');

    function clearLog() {
        const r = logRoot();
        if (r) r.textContent = '';
    }

    function hr() {
        addLine('─'.repeat(48), 'log__sep');
    }

    function addLine(text, cls = '') {
        const d = document.createElement('div');
        d.className = cls || '';
        d.textContent = text;
        logRoot().appendChild(d);
    }

    function addHeader(t) {
        addLine(t, 'log__h1');
    }

    const tests = [];
    let current = null;
    let lastResults = [];
    let rowRefs = [];

    function note(msg) {
        if (current) current.details.push(String(msg));
    }

    function noteKV(label, value) {
        if (current) current.details.push(`${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
    }

    function test(name, fn) {
        tests.push({name, fn, details: [], duration: 0, pass: null, error: null});
    }

    function applyFilter(mode) {
        rowRefs.forEach(ref => {
            const show = (mode === 'all') || (mode === 'failed' && !ref.pass);
            ref.row.style.display = show ? '' : 'none';
            if (!show) {
                ref.details.hidden = true;
                ref.btn.setAttribute('aria-expanded', 'false');
            }
            ref.details.style.display = show ? '' : 'none';
        });
    }

    function expandAll() {
        rowRefs.forEach(r => {
            r.details.hidden = false;
            r.btn.setAttribute('aria-expanded', 'true');
        });
    }

    function collapseAll() {
        rowRefs.forEach(r => {
            r.details.hidden = true;
            r.btn.setAttribute('aria-expanded', 'false');
        });
    }

    function exportJSON() {
        const payload = {
            timestamp: new Date().toISOString(),
            totals: {
                total: lastResults.length,
                passed: lastResults.filter(t => t.pass).length,
                failed: lastResults.filter(t => !t.pass).length
            },
            tests: lastResults.map(t => ({
                name: t.name, pass: t.pass, duration_ms: t.duration, details: t.details,
                error: t.error ? {
                    message: String(t.error.message || t.error),
                    stack: String(t.error.stack || '')
                } : null
            }))
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const ts = new Date().toISOString().replace(/[:.]/g, '-');
        a.href = url;
        a.download = `tests-${ts}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function renderTestRow(t) {
        const row = document.createElement('div');
        row.className = `log__row ${t.pass ? 'log__row--pass' : 'log__row--fail'}`;

        const btn = document.createElement('button');
        btn.className = 'log__toggle';
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = '▸';

        const name = document.createElement('div');
        name.className = 'log__name';
        name.textContent = `${t.pass ? '✔' : '✖'} ${t.name}`;

        const dur = document.createElement('div');
        dur.className = 'log__dur';
        dur.textContent = `${t.duration} ms`;

        const details = document.createElement('div');
        details.className = 'log__details';
        details.hidden = true;

        const blocks = [];
        if (t.details.length) blocks.push(section('Подробно', t.details.join('\n')));
        if (!t.pass && t.error) {
            blocks.push(section('Ошибка', String(t.error.message)));
            if (t.error.stack) blocks.push(section('Stack', String(t.error.stack)));
        }
        if (!blocks.length) blocks.push(section('Детали', 'нет подробностей'));
        blocks.forEach(b => details.appendChild(b));

        btn.addEventListener('click', () => {
            const expanded = btn.getAttribute('aria-expanded') === 'true';
            btn.setAttribute('aria-expanded', String(!expanded));
            details.hidden = expanded;
        });

        row.append(btn, name, dur);
        logRoot().appendChild(row);
        logRoot().appendChild(details);

        rowRefs.push({row, details, btn, pass: t.pass, name: t.name});
    }

    function section(title, text) {
        const wrap = document.createElement('div');
        const p = document.createElement('p');
        p.textContent = title + ':';
        const code = document.createElement('code');
        code.textContent = text;
        wrap.append(p, code);
        return wrap;
    }

    function renderSummary(passed, total, extra = []) {
        const sum = document.createElement('div');
        sum.className = 'log__summary';
        sum.style.color = passed === total ? 'var(--pass)' : 'var(--fail)';
        sum.textContent = `${passed}/${total} passed${total - passed ? `, ${total - passed} failed` : ''}`;
        logRoot().appendChild(sum);
        extra.forEach(line => addLine(`✖ ${line}`, 'log__sep'));
    }

    const assert = {
        ok(c, m = 'Assertion failed') {
            if (!c) throw new Error(m);
        },
        equal(a, e, m = '') {
            if (!Object.is(a, e)) throw new Error(m || `Expected ${e}, got ${a}`);
        },
        type(v, t, m = '') {
            if (typeof v !== t) throw new Error(m || `Expected typeof ${t}, got ${typeof v}`);
        },
        inRange(v, min, max, m = '') {
            if (!(v >= min && v <= max)) throw new Error(m || `Expected ${v} in [${min}, ${max}]`);
        },
        isInteger(v, m = '') {
            if (!Number.isInteger(v)) throw new Error(m || `Expected integer, got ${v}`);
        },
    };
    const delay = (ms) => new Promise(r => setTimeout(r, ms));

    const spy = {
        async alert(run) {
            const orig = globalThis.alert || (() => {
            });
            const calls = [];
            globalThis.alert = (msg) => {
                calls.push(String(msg));
            };
            try {
                await run(calls);
            } finally {
                globalThis.alert = orig;
            }
            return calls;
        },
        async console(run) {
            const orig = console.log;
            const calls = [];
            console.log = (...args) => {
                calls.push(args.map(String).join(' '));
            };
            try {
                await run(calls);
            } finally {
                console.log = orig;
            }
            return calls;
        }
    };

    async function runAll() {
        clearLog();
        rowRefs = [];
        lastResults = [];

        addHeader('JS Unit Tests');
        hr();

        const required = [
            'getMonth', 'createAdder', 'repeatWord', 'getPercents', 'countDown',
            'sayHello', 'ZeroToNineAsync', 'random', 'serverMock', 'createCounter'
        ];

        function exists(name) {
            try {
                if (typeof globalThis[name] !== 'undefined') return true;
                /* eslint-disable-next-line no-eval */
                return typeof eval(name) !== 'undefined';
            } catch {
                return false;
            }
        }

        for (const key of required) {
            if (!exists(key)) {
                renderSummary(0, 0, [`Не найдена сущность ${key}.`]);
                return;
            }
        }

        tests.length = 0;

        test('getMonth — корректные месяцы (1 и 12)', () => {
            note('1 → январь, 12 → декабрь');
            assert.equal(getMonth(1), 'январь');
            assert.equal(getMonth(12), 'декабрь');
        });
        test('getMonth — граничные/невалидные', () => {
            assert.equal(getMonth(0), 'неизвестно');
            assert.equal(getMonth(13), 'неизвестно');
            assert.equal(getMonth(1.5), 'неизвестно');
            assert.equal(getMonth('1'), 'неизвестно');
            assert.equal(getMonth(NaN), 'неизвестно');
        });

        test('createAdder — сложение чисел', () => {
            const add10 = createAdder(10);
            const r1 = add10(5), r2 = add10(-3);
            noteKV('Вычисления', {'10+5': r1, '10+(-3)': r2});
            assert.equal(r1, 15);
            assert.equal(r2, 7);
        });
        test('createAdder — строка → конкатенация', () => {
            const add2 = createAdder(2);
            const r = add2('3');
            noteKV('Результат', r);
            assert.equal(r, '23');
        });

        test('repeatWord — базовый (3, silent=true)', () => {
            const s = repeatWord('word', 3, {silent: true});
            noteKV('Строка', s);
            assert.equal(s, 'word1, word2, word3, ');
        });
        test('repeatWord — 0 и отрицательное → пустая строка', () => {
            const s0 = repeatWord('x', 0, {silent: true});
            const sN = repeatWord('x', -7, {silent: true});
            noteKV('0', s0);
            noteKV('-7', sN);
            assert.equal(s0, '');
            assert.equal(sN, '');
        });
        test('repeatWord — (3.7 → 3) + alert', async () => {
            await spy.alert(() => {
                const s = repeatWord('a', 3.7);
                noteKV('Строка', s);
                assert.equal(s, 'a1, a2, a3, ');
            }).then(calls => {
                noteKV('alert.calls', calls);
                assert.equal(calls.length, 1);
                assert.equal(calls[0], 'a1, a2, a3, ');
            });
        });

        test('getPercents — корректные', () => {
            const cases = [[10, 200, 20], [0, 200, 0], [12.5, 80, 10], [-50, 10, -5]];
            noteKV('Кейсы', cases);
            for (const [p, n, exp] of cases) {
                const got = getPercents(p, n);
                noteKV(`${p}% от ${n}`, got);
                assert.equal(got, exp);
            }
        });
        test('getPercents — строковое число → Number', () => {
            const r = getPercents('10', 200);
            noteKV('"10", 200', r);
            assert.equal(r, 20);
        });
        test('getPercents — нечисло → NaN', () => {
            const r = getPercents('abc', 200);
            noteKV('"abc", 200', String(r));
            assert.ok(Number.isNaN(r));
        });

        test('countDown — печатает 3..1', async () => {
            const logs = await spy.console(() => countDown(3));
            noteKV('logs', logs);
            assert.equal(logs.join('|'), '3|2|1');
        });
        test('countDown — n=0 ничего не печатает', async () => {
            const logs = await spy.console(() => countDown(0));
            noteKV('logs', logs);
            assert.equal(logs.length, 0);
        });

        test('sayHello — не более 3 раз', async () => {
            const names = ['Ada', 'Bob', 'C++', 'Fourth'];
            const logs = await spy.console(() => {
                names.forEach(n => sayHello(n));
            });
            noteKV('logs', logs);
            assert.ok(logs.length <= 3);
            const expectedPrefix = ['Hello, Ada', 'Hello, Bob', 'Hello, C++'];
            for (let i = 0; i < logs.length; i++) assert.equal(logs[i], expectedPrefix[i]);
        });

        test('random — целые значения в [2,5]', () => {
            const sample = [];
            for (let i = 0; i < 200; i++) {
                const v = random(2, 5);
                sample.push(v);
                assert.inRange(v, 2, 5);
                assert.isInteger(v);
            }
            noteKV('sample', sample.slice(0, 20));
        });
        test('random — min==max', () => {
            assert.equal(random(7, 7), 7);
        });

        test('serverMock — корректная форма данных', async () => {
            const products = await new Promise((resolve) => serverMock(1, resolve));
            noteKV('sample(3)', products.slice(0, 3));
            assert.ok(Array.isArray(products));
            assert.inRange(products.length, 5, 10);
            for (const p of products) {
                assert.type(p, 'object');
                assert.type(p.name, 'string');
                assert.ok(p.name.length > 0);
                assert.isInteger(p.price);
                assert.inRange(p.price, 300, 10000);
            }
        });

        test('createCounter — set/count/value/print', async () => {
            const c = createCounter(10);
            assert.equal(c.value(), 10);
            c.count();
            assert.equal(c.value(), 11);
            c.set(42);
            assert.equal(c.value(), 42);
            const logs = await spy.console(() => c.print());
            noteKV('print logs', logs);
            assert.equal(logs[0], '42');
        });

        test('ZeroToNineAsync — 0..9', async () => {
            const logs = await spy.console(async () => {
                ZeroToNineAsync();
                await delay(10);
            });
            noteKV('logs', logs);
            assert.equal(logs.length, 10);
            assert.equal(logs[0], '0');
            assert.equal(logs[9], '9');
        });

        let passed = 0;
        for (const t of tests) {
            current = t;
            const t0 = performance.now();
            try {
                await t.fn();
                t.duration = Math.max(1, Math.round(performance.now() - t0));
                t.pass = true;
                passed++;
            } catch (e) {
                t.duration = Math.max(1, Math.round(performance.now() - t0));
                t.pass = false;
                t.error = e;
            } finally {
                current = null;
                lastResults.push({...t});
                renderTestRow(t);
            }
        }

        hr();
        renderSummary(passed, tests.length);
        applyFilter($('#filterSelect')?.value || 'all');
    }

    document.addEventListener('DOMContentLoaded', () => {
        $('#runBtn')?.addEventListener('click', runAll);
        $('#filterSelect')?.addEventListener('change', (e) => applyFilter(e.target.value));
        $('#expandAllBtn')?.addEventListener('click', expandAll);
        $('#collapseAllBtn')?.addEventListener('click', collapseAll);
        $('#exportBtn')?.addEventListener('click', exportJSON);
        runAll();
    });
})();
