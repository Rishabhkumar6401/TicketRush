import { Checkout } from "./Checkout";

export const metadata = { title: "Checkout" };

export default async function Page({ params }) {
  const { orderId } = await params;
  return <Checkout orderId={orderId} />;
}
