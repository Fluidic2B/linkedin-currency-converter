import { env, SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// ── Unit tests (call worker.fetch directly) ────────────────────────────────

describe("Unit: GET /", () => {
  it("returns 200 with hello world payload", async () => {
    const req = new Request("http://localhost/");
    const res = await worker.fetch(req, env, {} as ExecutionContext);
    expect(res.status).toBe(200);
    const body = await res.json<{ message: string }>();
    expect(body).toEqual({ message: "Hello, World!" });
  });
});

describe("Unit: GET /convert — validation errors", () => {
  async function convert(params: string): Promise<Response> {
    return worker.fetch(
      new Request(`http://localhost/convert?${params}`),
      env,
      {} as ExecutionContext
    );
  }

  it("returns 400 when all params are missing", async () => {
    const res = await convert("");
    expect(res.status).toBe(400);
  });

  it("returns 400 when amount is missing", async () => {
    const res = await convert("from=USD&to=EUR");
    expect(res.status).toBe(400);
  });

  it("returns 400 when from is missing", async () => {
    const res = await convert("amount=100&to=EUR");
    expect(res.status).toBe(400);
  });

  it("returns 400 when to is missing", async () => {
    const res = await convert("amount=100&from=USD");
    expect(res.status).toBe(400);
  });

  it("returns 400 for non-numeric amount", async () => {
    const res = await convert("amount=abc&from=USD&to=EUR");
    expect(res.status).toBe(400);
  });

  it("returns 400 for amount <= 0", async () => {
    const res = await convert("amount=0&from=USD&to=EUR");
    expect(res.status).toBe(400);

    const res2 = await convert("amount=-5&from=USD&to=EUR");
    expect(res2.status).toBe(400);
  });

  it("returns 400 when neither from nor to is USD", async () => {
    const res = await convert("amount=100&from=EUR&to=JPY");
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toMatch(/USD/i);
  });

  it("returns 400 for unknown ISO code", async () => {
    const res = await convert("amount=100&from=USD&to=ZZZ");
    expect(res.status).toBe(400);
    const body = await res.json<{ error: string }>();
    expect(body.error).toMatch(/unknown currency/i);
  });
});

describe("Unit: GET /convert — USD to USD", () => {
  it("returns convertedAmount === amount with rate 1", async () => {
    const req = new Request("http://localhost/convert?amount=42&from=USD&to=USD");
    const res = await worker.fetch(req, env, {} as ExecutionContext);
    expect(res.status).toBe(200);
    const body = await res.json<{ success: boolean; data: { convertedAmount: number; exchangeRate: number } }>();
    expect(body.success).toBe(true);
    expect(body.data.convertedAmount).toBe(42);
    expect(body.data.exchangeRate).toBe(1);
  });
});

describe("Unit: GET /unknown", () => {
  it("returns 404", async () => {
    const req = new Request("http://localhost/unknown");
    const res = await worker.fetch(req, env, {} as ExecutionContext);
    expect(res.status).toBe(404);
  });
});

// ── Integration tests (SELF.fetch — full HTTP dispatch via workerd) ─────────

describe("Integration: GET /", () => {
  it("returns 200 with hello world payload", async () => {
    const res = await SELF.fetch("http://localhost/");
    expect(res.status).toBe(200);
    const body = await res.json<{ message: string }>();
    expect(body).toEqual({ message: "Hello, World!" });
  });
});

describe("Integration: GET /convert", () => {
  it("USD → EUR succeeds with positive convertedAmount", async () => {
    const res = await SELF.fetch("http://localhost/convert?amount=100&from=USD&to=EUR");
    expect(res.status).toBe(200);
    const body = await res.json<{ success: boolean; data: { convertedAmount: number } }>();
    expect(body.success).toBe(true);
    expect(body.data.convertedAmount).toBeGreaterThan(0);
  });

  it("EUR → USD succeeds (reverse conversion)", async () => {
    const res = await SELF.fetch("http://localhost/convert?amount=50&from=EUR&to=USD");
    expect(res.status).toBe(200);
    const body = await res.json<{ success: boolean; data: { convertedAmount: number } }>();
    expect(body.success).toBe(true);
    expect(body.data.convertedAmount).toBeGreaterThan(0);
  });

  it("EUR → JPY returns 400 (non-USD pair)", async () => {
    const res = await SELF.fetch("http://localhost/convert?amount=100&from=EUR&to=JPY");
    expect(res.status).toBe(400);
  });
});
