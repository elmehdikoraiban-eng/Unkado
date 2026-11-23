import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Request } from "express";
import { buildMetaEvent, normalizePhone, sendMetaEvent } from "../src/common/meta";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const req = (headers: Record<string, string>) => ({ headers, socket: { remoteAddress: "10.0.0.1" } }) as unknown as Request;
const user = { id: "u1", email: " Sara@Mail.com ", phone: "06 12 34 56 78" };

describe("API Conversions Meta", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("met le téléphone marocain au format 212…", () => {
    expect(normalizePhone("06 12 34 56 78")).toBe("212612345678");
    expect(normalizePhone("+212 6 12 34 56 78")).toBe("212612345678");
    expect(normalizePhone("00212612345678")).toBe("212612345678");
  });

  it("hache email et téléphone, garde l'event_id, l'IP et les cookies du pixel", () => {
    const e = buildMetaEvent(
      req({ "x-forwarded-for": "41.1.2.3, 10.0.0.1", "user-agent": "UA", cookie: "_fbp=fb.1.1.2; _fbc=fb.1.1.abc", referer: "https://unkado.com/fr/quiz" }),
      "Lead", user, "evt-12345678", 1_700_000_000_000,
    );
    expect(e).toMatchObject({ event_name: "Lead", event_id: "evt-12345678", event_time: 1_700_000_000, action_source: "website", event_source_url: "https://unkado.com/fr/quiz" });
    expect(e.user_data).toEqual({
      external_id: [sha("u1")], em: [sha("sara@mail.com")], ph: [sha("212612345678")],
      client_ip_address: "41.1.2.3", client_user_agent: "UA", fbp: "fb.1.1.2", fbc: "fb.1.1.abc",
    });
  });

  it("n'envoie rien sans jeton", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await sendMetaEvent(req({}), "Lead", user, {});
    expect(f).not.toHaveBeenCalled();
  });

  it("envoie au pixel unkado avec l'event_id du navigateur, et n'échoue jamais", async () => {
    const f = vi.fn().mockRejectedValue(new Error("réseau"));
    vi.stubGlobal("fetch", f);
    await expect(sendMetaEvent(req({ "x-meta-event-id": "abcdef12-3456", cookie: "un_consent=yes" }), "CompleteRegistration", user, { META_CAPI_TOKEN: "t" })).resolves.toBeUndefined();
    const [url, init] = f.mock.calls[0];
    expect(url).toContain("/1718718733005990/events?access_token=t");
    expect(JSON.parse(init.body).data[0]).toMatchObject({ event_name: "CompleteRegistration", event_id: "abcdef12-3456" });
  });

  it("n'envoie rien sans « Accepter » sur la bannière cookies", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await sendMetaEvent(req({ "x-meta-event-id": "abcdef12-3456" }), "Lead", user, { META_CAPI_TOKEN: "t" });
    await sendMetaEvent(req({ cookie: "un_consent=no" }), "Lead", user, { META_CAPI_TOKEN: "t" });
    expect(f).not.toHaveBeenCalled();
  });
});
