import { RouteFocusModal } from "../../../components/common/modals/route-focus-modal";
import { OrderCreateForm } from "./order-create-form";

const OrderCreate = () => {
  return (
    <RouteFocusModal>
      <OrderCreateForm />
    </RouteFocusModal>
  );
};

export default OrderCreate;
