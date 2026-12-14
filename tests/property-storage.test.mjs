import test from "node:test";
import assert from "node:assert/strict";
import { listingInput, stored, prefix } from "../lib/listing.ts";
import { demoProperties } from "../lib/demo-properties.ts";

test("all existing properties can be edited without replacing legacy images", () => {
  for (const details of demoProperties) {
    const row = listingInput.parse({ id: details.id, revision: 1, published: true, details });
    assert.equal(row.details.image, details.image);
    assert.deepEqual(row.details.gallery, details.gallery);
    assert.equal("id" in row.details,false);
  }
});
test("gallery accepts durable photo references, not browser URLs or arbitrary paths", () => {
  const image = prefix + crypto.randomUUID() + ".jpg";
  const input = {id:null, revision:null, published:false, details:{...demoProperties[0], image, gallery:[image]}};
  assert.ok(stored(image));
  assert.ok(listingInput.safeParse(input).success);
  for (const invalid of ["blob:local","data:text/html,test",prefix+"../x.jpg","https://images.unsplash.com.example.org/test.jpg"]) {
    assert.equal(listingInput.safeParse({...input, details:{...input.details,image:invalid}}).success,false);
  }
  assert.equal(listingInput.safeParse({...input,details:{...input.details,gallery:Array(9).fill(image)}}).success,false);
});
