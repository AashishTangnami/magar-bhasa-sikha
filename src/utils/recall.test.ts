import { describe, it, expect } from 'vitest';
import {
  KNOWN_BOX,
  answerWord,
  createRecallBook,
  dayNumber,
  dueCount,
  dueKeys,
  isKnown,
  knownCount,
  meetWord,
  parseRecallBook,
  recallOptions,
  serializeRecallBook,
} from './recall';

const TODAY = 20_000;

describe('spaced recall', () => {
  it('keeps box and due day in typed arrays', () => {
    const book = meetWord(createRecallBook(), 'wb-water', TODAY);
    expect(book.box).toBeInstanceOf(Uint8Array);
    expect(book.due).toBeInstanceOf(Uint16Array);
    expect(book.keys).toEqual(['wb-water']);
  });

  it('a word that has just been met can be asked today, and meeting it again changes nothing', () => {
    const book = meetWord(createRecallBook(), 'wb-water', TODAY);
    expect(dueKeys(book, TODAY)).toEqual(['wb-water']);
    expect(meetWord(book, 'wb-water', TODAY + 5)).toBe(book);
  });

  it('spaces correct answers further apart and brings a missed word back the next day', () => {
    let book = meetWord(createRecallBook(), 'wb-water', TODAY);
    book = answerWord(book, 'wb-water', true, TODAY);
    expect(dueCount(book, TODAY)).toBe(0);
    expect(dueCount(book, TODAY + 1)).toBe(1);
    book = answerWord(book, 'wb-water', true, TODAY + 1);
    expect(dueCount(book, TODAY + 3)).toBe(0);
    expect(dueCount(book, TODAY + 4)).toBe(1);
    book = answerWord(book, 'wb-water', false, TODAY + 4);
    expect(dueCount(book, TODAY + 4)).toBe(0);
    expect(dueCount(book, TODAY + 5)).toBe(1);
    expect(isKnown(book, 'wb-water')).toBe(false);
  });

  it('a word counts as known only after being remembered on two different days', () => {
    let book = meetWord(createRecallBook(), 'wb-fire', TODAY);
    book = answerWord(book, 'wb-fire', true, TODAY);
    book = answerWord(book, 'wb-fire', true, TODAY);
    expect(isKnown(book, 'wb-fire')).toBe(false);
    book = answerWord(book, 'wb-fire', true, TODAY + 1);
    expect(isKnown(book, 'wb-fire')).toBe(true);
    expect(knownCount(book)).toBe(1);
    expect(KNOWN_BOX).toBe(2);
  });

  it('survives a round trip and ignores junk in storage', () => {
    let book = meetWord(createRecallBook(), 'wb-fire', TODAY);
    book = answerWord(book, 'wb-fire', true, TODAY);
    const back = parseRecallBook(JSON.parse(JSON.stringify(serializeRecallBook(book))));
    expect(back.keys).toEqual(book.keys);
    expect([...back.box]).toEqual([...book.box]);
    expect([...back.due]).toEqual([...book.due]);
    for (const junk of [null, 3, [], { a: 1 }, { a: ['x', 2] }, { a: [99, -4] }]) {
      expect(parseRecallBook(junk).keys.length).toBeLessThanOrEqual(1);
    }
    expect(parseRecallBook({ a: [99, -4] }).box[0]).toBeLessThanOrEqual(5);
  });

  it('offers the answer once among distinct choices, and not always in the same place', () => {
    const pool = ['a', 'b', 'c', 'd', 'e', 'f'];
    const places = new Set<number>();
    for (let seed = 0; seed < 30; seed++) {
      const options = recallOptions('c', pool, 3, seed);
      expect(options).toHaveLength(3);
      expect(new Set(options).size).toBe(3);
      expect(options.filter((o) => o === 'c')).toHaveLength(1);
      places.add(options.indexOf('c'));
    }
    expect(places.size).toBe(3);
  });

  it('counts days in local time', () => {
    const lateEvening = new Date(2026, 11, 22, 23, 59);
    const nextMorning = new Date(2026, 11, 23, 0, 1);
    expect(dayNumber(nextMorning) - dayNumber(lateEvening)).toBe(1);
  });
});
