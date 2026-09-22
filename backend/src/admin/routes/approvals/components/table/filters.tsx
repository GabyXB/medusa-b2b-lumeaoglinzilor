import { ApprovalStatusType } from "../../../../../types/approval";

export const useApprovalsTableFilters = () => {
  const filters: any[] = [
    {
      label: "Stare",
      key: "status",
      type: "select",
      options: [
        { label: "În așteptare", value: ApprovalStatusType.PENDING },
        { label: "Aprobat", value: ApprovalStatusType.APPROVED },
        { label: "Respins", value: ApprovalStatusType.REJECTED },
      ],
    },
  ];

  return filters;
};
