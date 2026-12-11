import { createRazorpayOrder } from "../src/server/payments/razorpay-service";
import { getRazorpayConfig } from "../src/lib/env";

async function main() {
  const config = getRazorpayConfig();
  if (!config.isTestMode) {
    console.error("Refusing to run test:razorpay with live keys (must start with rzp_test_).");
    process.exit(1);
  }

  const order = await createRazorpayOrder({
    amountPaise: 100,
    receipt: `PF-TEST-${Date.now()}`.slice(0, 40),
  });

  if (order?.id) {
    console.log("Razorpay keys OK");
    process.exit(0);
  }
  console.error("Unexpected Razorpay response");
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Razorpay key check failed");
  process.exit(1);
});
