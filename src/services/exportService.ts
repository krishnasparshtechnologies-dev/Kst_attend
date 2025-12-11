import { v4 as uuidv4 } from 'uuid';
import { AttendanceAnalytics, Institute, ExportData } from '@/types/attendance';
import { store } from '@/db/store';

export class ExportService {
  async generatePDFReport(
    analytics: AttendanceAnalytics[],
    instituteId: string,
    period: 'daily' | 'weekly' | 'monthly'
  ): Promise<Buffer> {
    const institute = store.getInstitute(instituteId);
    const filename = `attendance_report_${period}_${Date.now()}.pdf`;

    const pdfContent = this.buildPDFContent(analytics, institute, period);

    const exportData: ExportData = {
      id: uuidv4(),
      generatedAt: new Date(),
      type: 'pdf',
      period,
      data: analytics,
      instituteId,
      filename,
    };

    console.log(`Generated PDF export: ${filename}`);

    return Buffer.from(pdfContent);
  }

  async generateExcelReport(
    analytics: AttendanceAnalytics[],
    instituteId: string,
    period: 'daily' | 'weekly' | 'monthly'
  ): Promise<Buffer> {
    const institute = store.getInstitute(instituteId);
    const filename = `attendance_report_${period}_${Date.now()}.xlsx`;

    const excelContent = this.buildExcelContent(analytics, institute, period);

    const exportData: ExportData = {
      id: uuidv4(),
      generatedAt: new Date(),
      type: 'excel',
      period,
      data: analytics,
      instituteId,
      filename,
    };

    console.log(`Generated Excel export: ${filename}`);

    return Buffer.from(excelContent);
  }

  private buildPDFContent(
    analytics: AttendanceAnalytics[],
    institute: Institute | undefined,
    period: string
  ): string {
    let content = '=== ATTENDANCE REPORT ===\n\n';

    if (institute) {
      content += `Institute: ${institute.name}\n`;
      if (institute.address) {
        content += `Address: ${institute.address}\n`;
      }
      if (institute.phone) {
        content += `Phone: ${institute.phone}\n`;
      }
      content += '\n';
    }

    content += `Report Period: ${period}\n`;
    content += `Generated: ${new Date().toLocaleString()}\n\n`;

    content += '=== SUMMARY ===\n\n';

    analytics.forEach((record) => {
      content += `User ID: ${record.userId}\n`;
      content += `Period: ${record.startDate.toLocaleDateString()} to ${record.endDate.toLocaleDateString()}\n`;
      content += `Total Days: ${record.totalDays}\n`;
      content += `Present: ${record.presentDays}\n`;
      content += `Absent: ${record.absentDays}\n`;
      content += `Late: ${record.lateDays}\n`;
      content += `Leave: ${record.leaveDays}\n`;
      content += `Half-day: ${record.halfDays}\n`;
      content += `Attendance %: ${record.attendancePercentage}%\n`;
      content += `Late %: ${record.latePercentage}%\n`;

      if (record.subjectWise && record.subjectWise.length > 0) {
        content += '\nSubject-wise Attendance:\n';
        record.subjectWise.forEach((subject) => {
          content += `  - ${subject.subjectName}: ${subject.attendancePercentage}% (${subject.attendedClasses}/${subject.totalClasses})\n`;
        });
      }

      content += '\n---\n\n';
    });

    return content;
  }

  private buildExcelContent(
    analytics: AttendanceAnalytics[],
    institute: Institute | undefined,
    period: string
  ): string {
    let content = 'USER_ID\tSTART_DATE\tEND_DATE\tTOTAL_DAYS\tPRESENT\tABSENT\tLATE\tLEAVE\tHALF_DAY\tATTENDANCE_PERCENTAGE\tLATE_PERCENTAGE\n';

    analytics.forEach((record) => {
      content += `${record.userId}\t`;
      content += `${record.startDate.toLocaleDateString()}\t`;
      content += `${record.endDate.toLocaleDateString()}\t`;
      content += `${record.totalDays}\t`;
      content += `${record.presentDays}\t`;
      content += `${record.absentDays}\t`;
      content += `${record.lateDays}\t`;
      content += `${record.leaveDays}\t`;
      content += `${record.halfDays}\t`;
      content += `${record.attendancePercentage}\t`;
      content += `${record.latePercentage}\n`;
    });

    return content;
  }
}

export const exportService = new ExportService();
