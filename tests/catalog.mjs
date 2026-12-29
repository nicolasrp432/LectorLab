import assert from "node:assert/strict";
import { skills, books, gadgets, course, complete, notebooks, kit, getProduct, getSkill, skillsOf, amazonUrl, productUrl } from "../src/data/catalog.js";

// Test skills integrity
assert.ok(skills.length >= 7, "Skills array should have at least 7 skills");
for (const s of skills) {
  assert.ok(s.slug, "Skill must have slug");
  assert.ok(s.name, "Skill must have name");
  assert.ok(Array.isArray(s.books) && s.books.length > 0, `Skill ${s.slug} must have books`);
  for (const bId of s.books) {
    const prod = getProduct(bId);
    assert.ok(prod, `Book ${bId} referenced in skill ${s.slug} must exist in catalog`);
    assert.equal(prod.type, "book");
  }
}

// Test books integrity
assert.ok(books.length > 0, "Books array not empty");
for (const b of books) {
  assert.ok(b.id, "Book must have id");
  assert.ok(b.title, "Book must have title");
  assert.ok(b.author, "Book must have author");
  const url = productUrl(b);
  assert.equal(new URL(url).protocol, "https:");
  assert.ok(["www.amazon.es", "www.planetadelibros.com", "www.casadellibro.com", "www.todocoleccion.net"].includes(new URL(url).hostname));
  if (b.buyUrl) assert.equal(url, b.buyUrl, "Use the verified edition link rather than a generic search");
}

// Test gadgets integrity
assert.ok(gadgets.length > 0, "Gadgets array not empty");
for (const g of gadgets) {
  assert.ok(g.id, "Gadget must have id");
  assert.ok(g.title, "Gadget must have title");
  assert.ok(g.image, "Gadget must have image");
  const url = productUrl(g);
  assert.equal(new URL(url).protocol, "https:");
  assert.ok(["www.amazon.es", "glocusent.com", "www.imosver.com", "www.pccomponentes.com", "www.leroymerlin.es", "activitea.es"].includes(new URL(url).hostname));
}

// Test course integrity
assert.ok(course.slug, "Course must have slug");
assert.equal(course.type, "course");
assert.equal(course.title, "Leer con criterio");
assert.equal(course.modules.length, 7, "Course has seven modules");
assert.equal(course.modules.flatMap(([, , lessons]) => lessons).length, 21, "Course has 21 lessons");
assert.equal(course.opening.title, "El hábito de abrirlo", "The course opens with the reading habit");
assert.equal(productUrl(course), `/tienda/${course.slug}/`);

// Test skillsOf
assert.deepEqual(skillsOf("curso-lectura-rapida"), ["leer-mejor"]);
const habitosSkills = skillsOf("habitos-atomicos");
assert.ok(habitosSkills.includes("foco-y-habitos"), "Habitos atomicos should be mapped to foco-y-habitos");

console.log("PASS: catalog data integrity, relations, productUrl and skills mappings validated.");

assert.equal(course.price, "39 €");
assert.equal(complete.price, "49 €");
assert.equal(productUrl(complete), "/tienda/leer-con-criterio-completo/");
assert.equal(getProduct(complete.id), complete);
assert.equal(notebooks.price, "19 €");
assert.equal(course.checkoutUrl, "", "The Worker decides when the course is on sale");
assert.equal(notebooks.checkoutUrl, "", "Pilot notebook sales are not open");
assert.equal(getProduct(notebooks.id), notebooks);
assert.equal(productUrl(notebooks), "/tienda/cuadernos-lectorlab/");
assert.deepEqual(skillsOf(notebooks.id), ["leer-mejor", "foco-y-habitos"]);
assert.ok(skillsOf("el-poder-de-tu-alter-ego").includes("foco-y-habitos"));

assert.equal(getProduct(kit.id), kit);
assert.equal(productUrl(kit), "/tienda/despues-de-leer/");
assert.equal(kit.checkoutUrl, "");
assert.ok(skillsOf(kit.id).every(slug => getSkill(slug)));

assert.equal(kit.price, "9,90 €");
assert.equal(kit.samplePages.length, 12);
assert.equal(kit.contents.length, 6);
assert.equal(kit.contents[0].title, "Libro ilustrado de 128 páginas");

for (const item of [...books, ...gadgets]) {
  const target = new URL(productUrl(item));
  assert.ok(item.retailer && item.buyUrl, item.id);
  assert.equal(target.href, item.buyUrl);
  assert.ok(!target.search && target.pathname !== '/' && target.pathname !== '/s', item.id);
}
assert.equal(new Set([...books, ...gadgets].map(productUrl)).size, books.length+gadgets.length);
