const MONTHS = [
    null,
    'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'
];

function getMonth(n) {
    return Number.isInteger(n) && n >= 1 && n <= 12 ? MONTHS[n] : 'неизвестно';
}

function createAdder(a) {
    return function addA(b) {
        return a + b;
    };
}

function repeatWord(word, count, {silent = false} = {}) {
    const list = Array.from({
        length: Math.max(0, count | 0)
    }, (_, i) => `${word}${i + 1}`);
    const result = list.join(', ') + (list.length ? ', ' : '');
    if (!silent) alert(result);
    return result;
}

function getPercents(percent, number) {
    return number / 100 * percent;
}

function countDown(n) {
    for (let i = n; i >= 1; --i) console.log(i);
}

const sayHello = (() => {
    let countCalls = 0;
    return name => {
        if (countCalls >= 3) return;
        console.log(`Hello, ${name}`);
        ++countCalls;
    };
})();

function ZeroToNineAsync() {
    for (let i = 0; i < 10; i++) setTimeout(() => console.log(i), 0);
}

const random = (min, max) => {
    const rand = min + Math.random() * (max + 1 - min);
    return Math.floor(rand);
};

const productNames = [
    'Орехи', 'Морковь', 'Спаржа', 'Печенье', 'Наушники', 'Молоко',
    'Сок', 'Контейнер', 'JS-разработчик', 'Прямые руки', 'Водка'
];

const getRandomProductName = () => productNames[random(0, productNames.length - 1)];
const getRandomPrice = () => random(300, 10000);

const serverMock = (latency, cb) => {
    const products = Array.from({length: random(5, 10)}).map(() => ({
        name: getRandomProductName(),
        price: getRandomPrice(),
    }));
    setTimeout(() => cb(products), latency);
};

const createCounter = (initial = 0) => {
    let n = initial;
    return {
        set(v) {
            n = v;
        },
        count() {
            n += 1;
        },
        value() {
            return n;
        },
        print() {
            console.log(n);
        }
    };
};

const api = {
    MONTHS, getMonth, createAdder, repeatWord, getPercents,
    countDown, sayHello, ZeroToNineAsync, random,
    serverMock, createCounter, getRandomProductName, getRandomPrice, productNames
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') Object.assign(window, api);