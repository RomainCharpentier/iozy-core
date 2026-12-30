/** What a link to the search page asks of it. Each value is a moment, so asking twice works twice. */
export interface SearchState {
  /** Put the caret in the field. */
  focus?: number
  /** Enter was pressed: go to the first gesture of the best result. */
  confirmed?: number
}
