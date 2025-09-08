import { OrdersActivity } from "@/components/OrdersActivity";

export default function Orders() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground">Track your listings, offers, and trade history</p>
      </div>

      <OrdersActivity />
    </div>
  );
}