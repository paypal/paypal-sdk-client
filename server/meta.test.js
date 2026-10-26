/* @flow */
/* eslint max-lines: off */

import cheerio from "cheerio";
import { describe, expect, test, afterEach } from "vitest";

import { VERSION } from "./constants";

import { unpackSDKMeta } from ".";

afterEach(() => {
  // eslint-disable-next-line no-process-env
  process.env.NODE_ENV = "test";
});

test("should construct a valid script url", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url with data-popups-disabled attribute", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: { "data-popups-disabled": "true" },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const dataPopUsDisabled = $("script").attr("data-popups-disabled");

  if (dataPopUsDisabled !== "true") {
    throw new Error(
      `Expected dataPopUsDisabled to be true  - got ${dataPopUsDisabled}`
    );
  }
});

test("should construct a valid script url with paypalobjects", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url with url encoded sdkMeta and trailing ? in checkout.js", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.js?";

  const { getSDKLoader } = unpackSDKMeta(
    encodeURIComponent(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    )
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== "https://www.paypalobjects.com/api/checkout.js") {
    throw new Error(`unexpected script url ${src}`);
  }
});

test("should construct a valid script url with checkout.js using the qa cdn", () => {
  const sdkUrl =
    "https://uideploy--staticcontent--7482d416a81b5--ghe.preview.dev.paypalinc.com/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url with checkout.js on localhost", () => {
  const sdkUrl = "http://localhost.paypal.com:8000/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a script url with checkout.js on localhost without a paypal.com domain", () => {
  // eslint-disable-next-line no-process-env
  process.env.NODE_ENV = "development";

  const sdkUrl = "http://localhost:8000/api/checkout.js";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (error) {
    throw new Error(`Should construct script with localhost url`);
  }
});

test("should not construct a script url with checkout.js for non-supported local urls", () => {
  // eslint-disable-next-line no-process-env
  process.env.NODE_ENV = "development";

  const sdkUrl = "http://not.a.supported.url:8000/api/checkout.js";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(
      `Should construct script with supported local urls: (localhost, loca.lt)`
    );
  }
});

test("should construct a valid minified script url with paypalobjects", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.min.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should prevent query string parameters with checkout.js", () => {
  const sdkUrl =
    "https://www.sandbox.paypal.com/cgi-bin/webscr/checkout.js?cmd=_flow&CONTEXT=wtgSziM4oze46J3pBRQ";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  // eslint-disable-next-line compat/compat
  const urlObject = new URL(sdkUrl);
  // we expect the query string params to be stripped out for v4
  urlObject.search = "";
  const expectedUrl = urlObject.toString();

  if (src !== expectedUrl) {
    throw new Error(`Expected script url to be ${expectedUrl} - got ${src}`);
  }
});

test("should construct a valid versioned script url with paypalobjects", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.4.0.125.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid versioned minified script url with paypalobjects", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.4.0.125.min.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid localhost script url", () => {
  const sdkUrl = "http://localhost.paypal.com:8000/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should unpack a valid sdk meta bundle with a component", () => {
  const sdkUrl =
    "https://www.paypal.com/sdk/js?client-id=foo&components=buttons";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should unpack a valid sdk meta bundle with multiple components", () => {
  const sdkUrl =
    "https://www.paypal.com/sdk/js?client-id=foo&components=buttons,hosted-fields";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should unpack a valid sdk meta bundle with multiple merchant-id email addresses", () => {
  const emails = [
    "test@gmail.com",
    "foo@bar.com",
    "test@test.org.uk",
    "test-test@test.com",
    "test.test@test.com",
    "test@test@test.com",
  ];

  const sdkUrl = `https://www.paypal.com/sdk/js?client-id=foo&merchant-id=${emails
    .map((anEmail) => encodeURIComponent(anEmail))
    .join(",")}`;

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should error out from invalid merchant-id email addresses", () => {
  const emails = ["@", "@io", "@test.com", "name@"];

  emails.forEach((email) => {
    const sdkUrl = `https://www.paypal.com/sdk/js?client-id=foo&merchant-id=${email}`;
    let error;

    try {
      unpackSDKMeta(
        Buffer.from(
          JSON.stringify({
            url: sdkUrl,
          })
        ).toString("base64")
      );
    } catch (err) {
      error = err;
    }

    if (!error) {
      throw new Error(`Expected error to be thrown for ${sdkUrl}`);
    }
  });
});

test("should error from very long merchant-id email addresses", () => {
  const longEmail = `${"a-very-long-email".repeat(20)}@a-very-long-domain.com`;
  const sdkUrl = `https://www.paypal.com/sdk/js?client-id=foo&merchant-id=${longEmail}`;
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown for ${sdkUrl}`);
  }
});

test("should construct a valid script url with multiple merchant ids", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";
  const merchantId = "abcd1234, abcd5678";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-merchant-id": merchantId,
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");
  const dataMerchantId = $("script").attr("data-merchant-id");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }

  if (dataMerchantId !== merchantId) {
    throw new Error(
      `Expected data-merchant-id to be ${merchantId} - got ${dataMerchantId}`
    );
  }
});

test("should construct a valid script url with a single merchant id in the url", () => {
  const merchantId = "UYEGJNV75RAJQ";
  const sdkUrl = `https://www.paypal.com/sdk/js?client-id=foo&merchant-id=${merchantId}`;

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url without invalid attributes", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "abc123",
          onload: "alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");
  const uid = $("script").attr("data-uid");
  const onload = $("script").attr("onload");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }

  if (uid !== "abc123") {
    throw new Error(`Expected data-uid to be "abc123" - got ${uid}`);
  }

  if (onload !== undefined) {
    throw new Error(
      `Expected invalid attribute to be undefined - got ${onload}`
    );
  }
});

const previouslyAllowedAttrs = [
  "data-amount",
  "data-client-token",
  "data-merchant-id",
  "data-partner-attribution-id",
  "data-popups-disabled",
  "data-enable-3ds",
  "data-sdk-integration-source",
  "data-client-metadata-id",
  "data-uid",
  "data-csp-nonce",
];

test.each(previouslyAllowedAttrs)(
  "should allow previously allowed attribute %s",
  (attr) => {
    const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

    const { getSDKLoader } = unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
          attrs: {
            [attr]: "test-value",
          },
        })
      ).toString("base64")
    );

    const $ = cheerio.load(getSDKLoader());
    const result = $("script").attr(attr);

    if (result !== "test-value") {
      throw new Error(`Expected ${attr} to be "test-value" - got ${result}`);
    }
  }
);

// Guards against: <script ... data-uid="" onload="alert('xss')"></script>
test("should encode unsafe characters in data attribute values", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "\" onload=\"alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").attr("onload") !== undefined) {
    throw new Error("Expected onload attribute to not be present");
  }
});

// Guards against: <script ... data-uid=""></script><script>alert('xss')</script><script src=""></script>
test("should encode script tag injection in data attribute values", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "\"></script><script>alert('xss')</script><script src=\"",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").length !== 1) {
    throw new Error(
      `Expected exactly 1 script element, got ${$("script").length}`
    );
  }
});

// Guards against: <script ... data-x onload="alert('xss')"></script>
test("should not allow attribute injection via spaces in data attribute name", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-x onload": "alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").attr("onload") !== undefined) {
    throw new Error("Expected onload attribute to not be present");
  }
});

test("should error out with an unsecure protocol", () => {
  const sdkUrl = "http://www.paypal.com/sdk/js?client-id=foo&";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid protocol", () => {
  const sdkUrl = "meep://www.paypal.com/sdk/js?client-id=foo";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid protocol in localhost", () => {
  const sdkUrl = "meep://localhost.paypal.com:8000/sdk/js?client-id=foo";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid host", () => {
  const sdkUrl = "https://?client-id=foo";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with no path", () => {
  const sdkUrl = "https://www.paypal.com?client-id=foo";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid path", () => {
  const sdkUrl = "https://www.paypal.com/sdk/meep?client-id=foo";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid legacy path", () => {
  const sdkUrl = "https://www.paypalobjects.com/foo.js";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an empty query param", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with a duplicated query param", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo&client-id=bar";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid query param", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo&foo=bar";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with an invalid query value", () => {
  const sdkUrl = 'https://www.paypal.com/sdk/js?client-id="foo"';
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out with a hash", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo#bar";
  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should construct a valid loader even when no url passed", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    name: "xcomponent__ppcheckout__latest__abc12345",
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const scriptz = $$("script[data-paypal-checkout]");
  const src = scriptz.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid minified loader even when no url passed", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.min.js";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    name: "xcomponent__ppcheckout__min__abc12345",
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const src = $$("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid version loader even when no url passed", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.4.0.435.js";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    name: "xcomponent__ppcheckout__4_0_435__abc12345",
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const src = $$("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid loader even when no url passed with version 4", () => {
  const sdkUrl = "https://www.paypalobjects.com/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    name: "xcomponent__ppcheckout__4__abc12345",
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const scriptz = $$("script[data-paypal-checkout]");
  const src = scriptz.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid loader even when no url passed with version 5 in a popup", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foobarbaz";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    opener: {
      document: {
        querySelector: (selector) => {
          if (selector !== 'script[src*="/sdk/js"]') {
            throw new Error(
              `Expected selector to be 'script[src*="/sdk/js"]', got ${selector}`
            );
          }

          return {
            src: sdkUrl,
          };
        },
      },
    },
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const scriptz = $$("script");
  const src = scriptz.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid loader even when no url passed with version 5 in an iframe", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foobarbaz";

  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let scriptTag;

  // eslint-disable-next-line no-unused-vars
  const window = {
    parent: {
      document: {
        querySelector: (selector) => {
          if (selector !== 'script[src*="/sdk/js"]') {
            throw new Error(
              `Expected selector to be 'script[src*="/sdk/js"]', got ${selector}`
            );
          }

          return {
            src: sdkUrl,
          };
        },
      },
    },
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      scriptTag = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  const $$ = cheerio.load(scriptTag);
  const scriptz = $$("script");
  const src = scriptz.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should error out if a non http or https url passed", () => {
  const sdkUrl = "data://www.paypalobjects.com/api/checkout.js";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out if a non http or https url passed for the sdk", () => {
  const sdkUrl = "data://www.paypal.com/sdk/js?client-id=foo";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out if special characters are passed in the checkout.js path", () => {
  const sdkUrl = "https://www.paypalobjects.com/**/checkout.js";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out if a double && passed in the sdk url", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo&&currency=USD";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should error out if sdk url ends with &", () => {
  const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo&";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should construct a valid script url with paypalobjects on http", () => {
  const sdkUrl = "http://www.paypalobjects.com/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid min script url with paypalobjects on http", () => {
  const sdkUrl = "http://www.paypalobjects.com/api/checkout.min.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url hosted on objects.paypal.cn", () => {
  const sdkUrl = "http://www.objects.paypal.cn/api/checkout.js";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script[data-paypal-checkout]");
  const src = script.attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test("should construct a valid script url hosted on www.paypal.cn", () => {
  const sdkUrl = "https://www.paypal.cn/sdk/js?client-id=foo";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
});

test('should error when the script url does not start with "https://" or "http://"', () => {
  const sdkUrl = "\uFEFFhttps://www.paypal.com/sdk/js?client-id=foo";
  const sdkUrlLegacy = "\uFEFFhttp://www.paypalobjects.com/api/checkout.js";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrlLegacy,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

const packSDKMeta = (sdkUrl: string): string =>
  Buffer.from(JSON.stringify({ url: sdkUrl })).toString("base64");

const expectUnpackToThrow = (sdkUrl: string) => {
  let error;

  try {
    unpackSDKMeta(packSDKMeta(sdkUrl));
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown for ${sdkUrl}`);
  }
};

// Runs the generated loader against a fake opener window whose sdk script has
// the given src. Returns whatever was passed to document.write, or undefined
// if the loader never wrote anything.
const runLoaderWithOpenerSrc = (openerSrc: string): ?string => {
  const { getSDKLoader } = unpackSDKMeta();

  const $ = cheerio.load(getSDKLoader());
  const script = $("script").html();

  let written: ?string;

  // eslint-disable-next-line no-unused-vars
  const window = {
    opener: {
      document: {
        querySelector: () => ({ src: openerSrc }),
      },
    },
  };

  // eslint-disable-next-line no-unused-vars
  const document = {
    write: (html) => {
      written = html;
    },
  };

  // eslint-disable-next-line no-eval, security/detect-eval-with-expression
  eval(script);

  return written;
};

test("should error when the sdk url contains quotes or angle brackets", () => {
  const badUrls = [
    'https://www.paypal.com/sdk/js?client-id=foo"bar"',
    "https://www.paypal.com/sdk/js?client-id=foo<bar>",
    "https://www.paypal.com/sdk/js?client-id=foo'bar",
    "https://www.paypal.com/sdk/js?client-id=foo`bar",
    "https://www.paypal.com/sdk/js?client-id=foo bar",
  ];

  for (const sdkUrl of badUrls) {
    expectUnpackToThrow(sdkUrl);
  }
});

test("should error when the sdk url contains userinfo", () => {
  expectUnpackToThrow("https://user:pass@www.paypal.com/sdk/js?client-id=foo");
});

test("should error for an invalid sdk url host", () => {
  expectUnpackToThrow("https://xn--zz.www.paypal.com/sdk/js?client-id=foo");
});

test("should not load an opener script src that is not a valid url", () => {
  const written = runLoaderWithOpenerSrc(
    "https://user@xn--zz.www.paypal.com/sdk/js"
  );

  if (written !== undefined) {
    throw new Error(
      `Expected document.write not to be called - got ${String(written)}`
    );
  }
});

test("should not load an opener script src containing invalid characters", () => {
  const written = runLoaderWithOpenerSrc('https://a"b.paypal.com/sdk/js');

  if (written !== undefined) {
    throw new Error(
      `Expected document.write not to be called - got ${String(written)}`
    );
  }
});

test("should html-escape the opener script src before writing it to the document", () => {
  const sdkUrl =
    "https://www.paypal.com/sdk/js?client-id=foo&components=buttons";

  const scriptTag = runLoaderWithOpenerSrc(sdkUrl);

  if (
    !scriptTag ||
    !scriptTag.includes("client-id=foo&amp;components=buttons")
  ) {
    throw new Error(
      `Expected escaped ampersand in script tag - got ${String(scriptTag)}`
    );
  }

  const src = cheerio.load(scriptTag)("script").attr("src");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to round-trip - got ${src}`);
  }
});

test("should emit the canonical url in the loader", () => {
  const sdkUrl =
    "https://www.paypal.com/sdk/js?client-id=foo&components=buttons";

  const { getSDKLoader } = unpackSDKMeta(packSDKMeta(sdkUrl));

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  if (src !== new URL(sdkUrl).href) {
    throw new Error(`Expected canonical script url - got ${src}`);
  }
});

test("should normalize the sdk url without double-encoding already-encoded values", () => {
  const sdkUrl =
    "https://WWW.PAYPAL.COM/sdk/js?client-id=foo%2Bbar&components=buttons";

  const { getSDKLoader } = unpackSDKMeta(packSDKMeta(sdkUrl));

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");

  const expected =
    "https://www.paypal.com/sdk/js?client-id=foo%2Bbar&components=buttons";

  if (src !== expected) {
    throw new Error(`Expected normalized script url ${expected} - got ${src}`);
  }
});

test("should error when invalid characters are found in the subdomain - we allow letters, numbers, . and -", () => {
  const sdkUrl =
    "https://\uff3cU0022\uff3cU003E\uff3cU003C\uff3cU002Fscript\uff3cU003E\uff3cU003Ciframe\uff3cU0020srcdoc\uff3cU003D\uff3cU0027.www.paypal.com/sdk/js?client-id=foo";

  let error;

  try {
    unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );
  } catch (err) {
    error = err;
  }

  if (!error) {
    throw new Error(`Expected error to be thrown`);
  }
});

test("should construct a valid web-sdk bridge url", () => {
  const sdkUrl =
    "https://www.paypal.com/web-sdk/v6/bridge?version=1.2.3&origin=https%3A%2F%2Fwww.example.com%3A8000&payment-flow=payment-handler&debug=true";
  const sdkUID = "abc123";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": sdkUID,
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const script = $("script");
  const src = script.attr("src");
  const uid = script.attr("data-uid");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }
  if (uid !== sdkUID) {
    throw new Error(`Expected data UID be ${sdkUID} - got ${uid}`);
  }
});

const validWebSDKBridgeUrls = [
  // evergreen version
  "https://www.paypal.com/web-sdk/v6/bridge",
  // evergreen version with sub-path
  "https://www.paypal.com/web-sdk/v6/bridge/popup-bridge",
  // evergreen version with multiple sub-path segments
  "https://www.paypal.com/web-sdk/v6/bridge/popup/handler",
  // evergreen version with arbitrary query parameters
  "https://www.paypal.com/web-sdk/v6/bridge?version=1.2.3&origin=https%3A%2F%2Fwww.example.com%3A8000&payment-flow=payment-handler&debug=true&foo=bar",
  // evergreen version with arbitrary query parameters
  "https://www.paypal.com/web-sdk/v6/bridge?version=1.2.3&origin=https%3A%2F%2Fwww.example.com%3A8000&presentation-mode=payment-handler&foo=bar",
  // pinned version in path
  "https://www.paypal.com/web-sdk/v6.48.1/bridge",
  // pinned version with arbitrary query parameters
  "https://www.paypal.com/web-sdk/v6.48.1/bridge?origin=https%3A%2F%2Fwww.example.com%3A8000&payment-flow=payment-handler&foo=bar",
  // pinned version with arbitrary query parameters
  "https://www.paypal.com/web-sdk/v6.48.1/bridge?origin=https%3A%2F%2Fwww.example.com%3A8000&presentation-mode=payment-handler&foo=bar",
  // pinned version with sub-path
  "https://www.paypal.com/web-sdk/v6.48.1/bridge/popup-bridge",
  // pinned version with pre-release tag in path
  "https://www.paypal.com/web-sdk/v6.48.1-beta.1/bridge",
];

test.each(validWebSDKBridgeUrls)(
  "should construct a valid web-sdk bridge script tag for %s",
  (sdkUrl) => {
    const { getSDKLoader } = unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
          attrs: {},
        })
      ).toString("base64")
    );

    const $ = cheerio.load(getSDKLoader());
    const script = $("script");
    const src = script.attr("src");

    if (src !== sdkUrl) {
      throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
    }
  }
);

const invalidWebSDKBridgeUrls = [
  // empty version
  "https://www.paypal.com/web-sdk/v/bridge",
  // invalid version
  "https://www.paypal.com/web-sdk/v^1.2.3/bridge",
  // missing bridge segment
  "https://www.paypal.com/web-sdk/v6/not-bridge",
  // path traversal
  "https://www.paypal.com/web-sdk/v6/bridge/../../../any-path-on-paypal",
  // encoded slash
  "https://www.paypal.com/web-sdk/v6/bridge%2F..%2F..%2Fany-path-on-paypal",
  // null byte injection
  "https://www.paypal.com/web-sdk/v6%00/bridge",
  // uppercase bridge
  "https://www.paypal.com/web-sdk/v6/BRIDGE",
  // missing version prefix
  "https://www.paypal.com/web-sdk/6/bridge",
  // missing bridge
  "https://www.paypal.com/web-sdk/v6",
  // arbitrary path under /web-sdk/
  "https://www.paypal.com/web-sdk/js",
  // arbitrary path under /web-sdk/v6/
  "https://www.paypal.com/web-sdk/v6/js",
];

test.each(invalidWebSDKBridgeUrls)(
  "should error for invalid web-sdk bridge url: %s",
  (sdkUrl) => {
    let error = null;
    try {
      unpackSDKMeta(
        Buffer.from(
          JSON.stringify({
            url: sdkUrl,
            attrs: {},
          })
        ).toString("base64")
      );
    } catch (err) {
      error = err;
    }

    if (!error) {
      throw new Error("Expected error to be thrown");
    }

    // make sure right validation is being used
    if (!error.message.includes("web-sdk bridge url")) {
      throw new Error(
        `Expected error message to mention "web-sdk bridge url", got: ${error.message}`
      );
    }
  }
);

// Guards against: <script src="https://www.paypal.com/web-sdk/v6/bridge?foo=bar" onload="alert('xss')"></script>
test("should encode unsafe characters in web-sdk bridge url", () => {
  const sdkUrl =
    "https://www.paypal.com/web-sdk/v6/bridge?foo=bar\" onload=\"alert('xss')";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {},
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").attr("onload") !== undefined) {
    throw new Error("Expected onload attribute to not be present");
  }
});

// Guards against: <script src="https://www.paypal.com/web-sdk/v6/bridge?foo=bar"></script><script>alert('xss')</script><script src=""></script>
test("should encode script tag injection in web-sdk bridge url", () => {
  const sdkUrl =
    "https://www.paypal.com/web-sdk/v6/bridge?foo=bar\"></script><script>alert('xss')</script><script src=\"";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {},
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").length !== 1) {
    throw new Error(
      `Expected exactly 1 script element, got ${$("script").length}`
    );
  }
});

test("should construct a valid web-sdk bridge url without invalid attributes", () => {
  const sdkUrl = "https://www.paypal.com/web-sdk/v6/bridge";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "abc123",
          onload: "alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const src = $("script").attr("src");
  const uid = $("script").attr("data-uid");
  const onload = $("script").attr("onload");

  if (src !== sdkUrl) {
    throw new Error(`Expected script url to be ${sdkUrl} - got ${src}`);
  }

  if (uid !== "abc123") {
    throw new Error(`Expected data-uid to be "abc123" - got ${uid}`);
  }

  if (onload !== undefined) {
    throw new Error(
      `Expected invalid attribute to be undefined - got ${onload}`
    );
  }
});

// Guards against: <script ... data-uid="" onload="alert('xss')"></script>
test("should encode unsafe characters in web-sdk bridge data attribute values", () => {
  const sdkUrl = "https://www.paypal.com/web-sdk/v6/bridge";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "\" onload=\"alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").attr("onload") !== undefined) {
    throw new Error("Expected onload attribute to not be present");
  }
});

// Guards against: <script ... data-uid=""></script><script>alert('xss')</script><script src=""></script>
test("should encode script tag injection in web-sdk bridge data attribute values", () => {
  const sdkUrl = "https://www.paypal.com/web-sdk/v6/bridge";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-uid": "\"></script><script>alert('xss')</script><script src=\"",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").length !== 1) {
    throw new Error(
      `Expected exactly 1 script element, got ${$("script").length}`
    );
  }
});

// Guards against: <script ... data-x onload="alert('xss')"></script>
test("should not allow attribute injection via spaces in web-sdk bridge data attribute name", () => {
  const sdkUrl = "https://www.paypal.com/web-sdk/v6/bridge";

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {
          "data-x onload": "alert('xss')",
        },
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());

  if ($("script").attr("onload") !== undefined) {
    throw new Error("Expected onload attribute to not be present");
  }
});

test("should include sdk-client version as a data attribute for web-sdk bridge urls", () => {
  const sdkUrl = "https://www.paypal.com/web-sdk/v6/bridge";
  const semverRegex = /^[0-9.A-Za-z-+]+$/;

  const { getSDKLoader } = unpackSDKMeta(
    Buffer.from(
      JSON.stringify({
        url: sdkUrl,
        attrs: {},
      })
    ).toString("base64")
  );

  const $ = cheerio.load(getSDKLoader());
  const version = $("script").attr("data-sdk-meta-contract-version");

  if (!semverRegex.test(version)) {
    throw new Error(
      `Expected data-sdk-meta-contract-version to be a valid version - got "${version}"`
    );
  }

  if (version !== VERSION) {
    throw new Error(
      `Expected data-sdk-meta-contract-version to be "${VERSION}" - got "${version}"`
    );
  }
});

describe("Utilities", () => {
  test("getSDKScriptUrl() matches sdkScript src", () => {
    const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

    const { getSDKLoader, getSDKScriptUrl } = unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
        })
      ).toString("base64")
    );

    const $ = cheerio.load(getSDKLoader());
    const src = $("script").attr("src");

    const sdkScriptUrl = getSDKScriptUrl();

    expect(sdkScriptUrl).toBe(sdkUrl);
    expect(sdkScriptUrl).toBe(src);
  });

  test("getSDKScriptAttributes() matches sdkScript data-attributes", () => {
    const sdkUrl = "https://www.paypal.com/sdk/js?client-id=foo";

    const attrs = {
      "data-uid": "uid",
      "data-popups-disabled": "true",
      "data-dummy-id": "begone",
    };

    const { getSDKLoader, getSDKScriptAttributes } = unpackSDKMeta(
      Buffer.from(
        JSON.stringify({
          url: sdkUrl,
          attrs,
        })
      ).toString("base64")
    );

    const $ = cheerio.load(getSDKLoader());
    const scriptTag = $("script");

    const result = getSDKScriptAttributes();

    expect(result).toBeDefined();
    expect(result).not.toHaveProperty("data-dummy-id");
    expect(attrs).toMatchObject(result);

    for (const [name, value] of Object.entries(result || {})) {
      expect(scriptTag.attr(name)).toBe(value);
    }
  });

  test("getSDKInlineScript() matches loader inline script", () => {
    const { getSDKLoader, getSDKInlineScript } = unpackSDKMeta();

    const $ = cheerio.load(getSDKLoader());
    const script = $("script").html();

    const result = getSDKInlineScript();
    expect(script).toContain(result);
  });
});
