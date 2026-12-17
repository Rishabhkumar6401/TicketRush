// Builds the "SET title = $1, venue = $2" part of an UPDATE.
// Column names can't be $n placeholders, so they only come from our own allowed list.
// Values always go in as $n.
function buildUpdate(changes, allowedColumns) {
  const columns = Object.keys(changes).filter((column) => allowedColumns.includes(column));

  return {
    setSql: columns.map((column, i) => `${column} = $${i + 1}`).join(", "),
    values: columns.map((column) => changes[column]),
  };
}

module.exports = { buildUpdate };
