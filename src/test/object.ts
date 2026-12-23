function isObject(value: unknown): value is object {
  return Object(value) === value
}

export { isObject }
