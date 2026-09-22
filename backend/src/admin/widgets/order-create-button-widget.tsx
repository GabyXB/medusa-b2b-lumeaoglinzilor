import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Button, Container } from "@medusajs/ui";
import { useNavigate } from "react-router-dom";

const OrderCreateButtonWidget = () => {
  const navigate = useNavigate();

  return (
    <Container className="flex items-center justify-end p-4">
      <Button size="small" variant="secondary" onClick={() => navigate("create")}>
        Comandă nouă
      </Button>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.list.before",
});

export default OrderCreateButtonWidget;
