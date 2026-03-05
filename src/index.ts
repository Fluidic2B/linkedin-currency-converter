import csvText from '../data/currencies.csv';

interface Env {}

function parseCurrencyRates(csv: string): Map<string, number> {
  const rates = new Map<string, number>();
  const lines = csv.split('\n');
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = line.split(',');
    const iso = parts[4]?.trim().toUpperCase();
    const rate = parseFloat(parts[2]?.trim());
    if (!iso || isNaN(rate) || rate <= 0) continue;
    rates.set(iso, rate);
  }
  return rates;
}

const RATES: Map<string, number> = parseCurrencyRates(csvText);

function handleConvert(params: URLSearchParams, rates: Map<string, number>): Response {
  const amountStr = params.get('amount');
  const from = params.get('from');
  const to = params.get('to');

  if (amountStr === null || from === null || to === null) {
    return Response.json({ error: 'Missing required query parameters: amount, from, to' }, { status: 400 });
  }

  const amount = parseFloat(amountStr);
  if (!isFinite(amount)) {
    return Response.json({ error: 'Invalid amount: must be a finite number' }, { status: 400 });
  }
  if (amount <= 0) {
    return Response.json({ error: 'Invalid amount: must be greater than zero' }, { status: 400 });
  }

  const fromUpper = from.toUpperCase();
  const toUpper = to.toUpperCase();

  if (fromUpper !== 'USD' && toUpper !== 'USD') {
    return Response.json({ error: 'Unsupported conversion: at least one of "from" or "to" must be USD' }, { status: 400 });
  }

  const timestamp = new Date().toISOString();

  if (fromUpper === 'USD' && toUpper === 'USD') {
    return Response.json({
      success: true,
      data: { amount, from: fromUpper, to: toUpper, convertedAmount: amount, exchangeRate: 1, timestamp },
    });
  }

  const foreignIso = fromUpper === 'USD' ? toUpper : fromUpper;
  const rate = rates.get(foreignIso);
  if (rate === undefined) {
    return Response.json({ error: `Unknown currency ISO code: ${foreignIso}` }, { status: 400 });
  }

  const convertedAmount = fromUpper === 'USD' ? amount * rate : amount / rate;
  return Response.json({
    success: true,
    data: { amount, from: fromUpper, to: toUpper, convertedAmount, exchangeRate: rate, timestamp },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/') {
      return Response.json({ message: 'Hello, World!' });
    }

    if (request.method === 'GET' && url.pathname === '/convert') {
      return handleConvert(url.searchParams, RATES);
    }

    return new Response('Not Found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
