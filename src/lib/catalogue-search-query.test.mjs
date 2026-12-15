import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatalogueProductSearchFilter,
  buildCatalogueSearchPattern,
} from "./catalogue-search-query.ts";

test("PostgREST OR search quotes commas, brackets, and reserved punctuation", () => {
  assert.equal(
    buildCatalogueProductSearchFilter("a,b[]().:*"),
    'name.ilike."%a,b[]().:*%",description.ilike."%a,b[]().:*%",fabric.ilike."%a,b[]().:*%"',
  );
});

test("LIKE wildcards and backslashes in search text are treated literally", () => {
  assert.equal(buildCatalogueSearchPattern("a%_b\\c"), "%a\\%\\_b\\\\c%");
  assert.equal(
    buildCatalogueProductSearchFilter("a%_b\\c"),
    String.raw`name.ilike."%a\\%\\_b\\\\c%",description.ilike."%a\\%\\_b\\\\c%",fabric.ilike."%a\\%\\_b\\\\c%"`,
  );
});

test("apostrophes remain searchable and quotes are escaped in PostgREST values", () => {
  assert.equal(
    buildCatalogueProductSearchFilter("a'b"),
    `name.ilike."%a'b%",description.ilike."%a'b%",fabric.ilike."%a'b%"`,
  );
  assert.equal(
    buildCatalogueProductSearchFilter('a"b\\c'),
    String.raw`name.ilike."%a\"b\\\\c%",description.ilike."%a\"b\\\\c%",fabric.ilike."%a\"b\\\\c%"`,
  );
});
