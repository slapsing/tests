const {
    getMonth, createAdder, repeatWord, getPercents, countDown,
    sayHello, ZeroToNineAsync, random, serverMock, createCounter
} = require('../func.js');

describe('getMonth', () => {
    test('валидные', () => {
        expect(getMonth(1)).toBe('январь');
        expect(getMonth(12)).toBe('декабрь');
    });
    test('невалидные/границы', () => {
        expect(getMonth(0)).toBe('неизвестно');
        expect(getMonth(13)).toBe('неизвестно');
        expect(getMonth(1.5)).toBe('неизвестно');
        expect(getMonth('1')).toBe('неизвестно');
    });
});

describe('createAdder', () => {
    test('числа', () => {
        const add10 = createAdder(10);
        expect(add10(5)).toBe(15);
        expect(add10(-3)).toBe(7);
    });
    test('строка → конкатенация', () => {
        const add2 = createAdder(2);
        expect(add2('3')).toBe('23');
    });
});

describe('repeatWord', () => {
    beforeEach(() => {
        global.alert.mockClear();
    });

    test('silent=true возвращает строку', () => {
        expect(repeatWord('w', 3, {silent: true})).toBe('w1, w2, w3, ');
    });

    test('silent=false вызывает alert 1 раз', () => {
        const res = repeatWord('x', 3);
        expect(res).toBe('x1, x2, x3, ');
        expect(global.alert).toHaveBeenCalledTimes(1);
        expect(global.alert).toHaveBeenCalledWith(res);
    });

    test('0 и отрицательное → пусто', () => {
        expect(repeatWord('x', 0, {silent: true})).toBe('');
        expect(repeatWord('x', -7, {silent: true})).toBe('');
    });
});

describe('getPercents', () => {
    test('корректные', () => {
        expect(getPercents(10, 200)).toBe(20);
        expect(getPercents(0, 200)).toBe(0);
        expect(getPercents(12.5, 80)).toBe(10);
        expect(getPercents(-50, 10)).toBe(-5);
    });
    test('строковое число приводится к Number', () => {
        expect(getPercents('10', 200)).toBe(20);
    });
    test('нечисло → NaN', () => {
        expect(Number.isNaN(getPercents('abc', 200))).toBe(true);
    });
});

describe('countDown', () => {
    const origLog = console.log;
    beforeEach(() => {
        console.log = jest.fn();
    });
    afterEach(() => {
        console.log = origLog;
    });

    test('печатает 3..1', () => {
        countDown(3);
        expect(console.log.mock.calls.map(c => c[0]).join('|')).toBe('3|2|1');
    });

    test('n=0 ничего не печатает', () => {
        countDown(0);
        expect(console.log).not.toHaveBeenCalled();
    });
});

describe('sayHello', () => {
    const origLog = console.log;
    beforeEach(() => {
        console.log = jest.fn();
    });
    afterEach(() => {
        console.log = origLog;
    });

    test('идемпотентная проверка: за 4 вызова ≤3 логов и префикс', () => {
        ['Ada', 'Bob', 'C++', 'Fourth'].forEach(n => sayHello(n));
        const logs = console.log.mock.calls.map(c => c[0]);
        expect(logs.length).toBeLessThanOrEqual(3);
        const expectedPrefix = ['Hello, Ada', 'Hello, Bob', 'Hello, C++'];
        logs.forEach((line, i) => expect(line).toBe(expectedPrefix[i]));
    });
});

describe('ZeroToNineAsync', () => {
    const origLog = console.log;
    beforeEach(() => {
        jest.useFakeTimers();
        console.log = jest.fn();
    });
    afterEach(() => {
        jest.useRealTimers();
        console.log = origLog;
    });

    test('0..9 с фейковыми таймерами', () => {
        ZeroToNineAsync();
        jest.runOnlyPendingTimers();

        expect(console.log).toHaveBeenCalledTimes(10);
        for (let i = 0; i < 10; i++) {
            expect(console.log).toHaveBeenNthCalledWith(i + 1, i);
        }

        const calls = console.log.mock.calls.map(([arg]) => arg);
        expect(calls).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });
});


describe('random', () => {
    test('в диапазоне и целое', () => {
        for (let i = 0; i < 200; i++) {
            const v = random(2, 5);
            expect(v).toBeGreaterThanOrEqual(2);
            expect(v).toBeLessThanOrEqual(5);
            expect(Number.isInteger(v)).toBe(true);
        }
    });
    test('min==max', () => {
        expect(random(7, 7)).toBe(7);
    });
});

describe('serverMock', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });

    test('форма данных', () => {
        const promise = new Promise(resolve => serverMock(50, resolve));
        jest.advanceTimersByTime(50);
        return promise.then(products => {
            expect(Array.isArray(products)).toBe(true);
            expect(products.length).toBeGreaterThanOrEqual(5);
            expect(products.length).toBeLessThanOrEqual(10);
            for (const p of products) {
                expect(typeof p).toBe('object');
                expect(typeof p.name).toBe('string');
                expect(p.name.length).toBeGreaterThan(0);
                expect(Number.isInteger(p.price)).toBe(true);
                expect(p.price).toBeGreaterThanOrEqual(300);
                expect(p.price).toBeLessThanOrEqual(10000);
            }
        });
    });
});

describe('createCounter', () => {
    const origLog = console.log;
    beforeEach(() => {
        console.log = jest.fn();
    });
    afterEach(() => {
        console.log = origLog;
    });

    test('set / count / value / print', () => {
        const c = createCounter(10);
        expect(c.value()).toBe(10);
        c.count();
        expect(c.value()).toBe(11);
        c.set(42);
        expect(c.value()).toBe(42);
        c.print();
        expect(console.log).toHaveBeenCalledWith(42);
    });
});
