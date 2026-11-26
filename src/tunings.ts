/**
 * The tunings the generator has a chord book for (standardShapes.ts).
 *
 * A tuning lists the notes of the open strings from the string a chord diagram
 * draws leftmost to the string it draws rightmost. On a guitar that is also
 * from the lowest string to the highest; on a ukulele it is not.
 */

/** A guitar in standard tuning, from the low E string to the high e string. */
export const GUITAR_STANDARD = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] as const

/**
 * A ukulele in standard tuning, from the G string to the A string. The tuning
 * is re-entrant – the G string is the "high G" – so it sounds higher than the C
 * and E strings beside it, and the lowest note of a chord usually sounds on the
 * C string.
 */
export const UKULELE_STANDARD = ['G4', 'C4', 'E4', 'A4'] as const
