export class GenerateReportDto {
  assessmentId!: string;
}

export class ReportResponseDto {
  id!: string;
  assessmentId!: string;
  status!: 'PENDING' | 'GENERATED' | 'FAILED';
  payload!: Record<string, unknown>;
  createdAt!: string;
}