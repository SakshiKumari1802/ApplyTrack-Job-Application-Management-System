export const toPublicApplication = (application) => {
  const value =
    typeof application.toObject === 'function'
      ? application.toObject()
      : application
  const { _id, __v, user, ...fields } = value

  return {
    id: _id.toString(),
    ...fields,
  }
}
