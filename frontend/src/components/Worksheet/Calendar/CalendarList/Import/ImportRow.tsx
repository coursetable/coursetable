import { useState } from 'react';
import { Button, Collapse, Dropdown, DropdownButton } from 'react-bootstrap';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';

import { buildCourseImports } from './courseImports';
import { updateWorksheetCourses } from '../../../../../queries/api/worksheets';
import {
  useWorksheetNumberOptions,
  type WorksheetCourse,
} from '../../../../../slices/WorksheetSlice';
import { useStore } from '../../../../../store';
import WorksheetStatusIcon from '../../../WorksheetStatusIcon';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetCalendarList components.
import styles from '../WorksheetCalendarList.module.css';

function ImportRow({
  courses,
  showImportRow,
  setShowImportRow,
  importTargetWorksheet,
  setImportTargetWorksheet,
}: {
  readonly courses: readonly WorksheetCourse[];
  readonly showImportRow: boolean;
  readonly setShowImportRow: (show: boolean) => void;
  readonly importTargetWorksheet: number;
  readonly setImportTargetWorksheet: (worksheetNumber: number) => void;
}) {
  const { viewedSeason, exoticWorksheet, worksheets } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      exoticWorksheet: state.exoticWorksheet,
      worksheets: state.worksheets,
    })),
  );
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);
  const [isImporting, setIsImporting] = useState(false);
  const importSeason = exoticWorksheet?.data.season ?? viewedSeason;
  const importWorksheetOptions = useWorksheetNumberOptions('me', importSeason);

  return (
    <Collapse in={showImportRow}>
      <div>
        <div className={styles.importRow}>
          <div className={styles.importTopRow}>
            <span className={styles.importLabel}>Import into:</span>
            <DropdownButton
              size="sm"
              variant="outline-secondary"
              className={styles.importDropdown}
              title={
                <>
                  {WorksheetStatusIcon(
                    importTargetWorksheet,
                    importWorksheetOptions[importTargetWorksheet]?.isPrivate,
                  )}
                  <span className={styles.importDropdownTitle}>
                    {importWorksheetOptions[importTargetWorksheet]?.label ??
                      'Main Worksheet'}
                  </span>
                </>
              }
              onSelect={(key) => {
                if (key !== null) setImportTargetWorksheet(Number(key));
              }}
            >
              {Object.values(importWorksheetOptions).map((opt) => (
                <Dropdown.Item
                  key={opt.value}
                  eventKey={opt.value}
                  active={opt.value === importTargetWorksheet}
                  className={styles.importDropdownItem}
                >
                  {WorksheetStatusIcon(opt.value, opt.isPrivate)}
                  {opt.label}
                </Dropdown.Item>
              ))}
            </DropdownButton>
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={isImporting}
            onClick={async () => {
              if (isImporting) return;
              setIsImporting(true);

              const targetWorksheet = worksheets
                ?.get(importSeason)
                ?.get(importTargetWorksheet);

              if (courses.length === 0) {
                toast.error('Current worksheet has no courses to import');
                setIsImporting(false);
                return;
              }

              const actions = buildCourseImports(
                courses,
                importSeason,
                importTargetWorksheet,
                targetWorksheet,
              );

              if (actions.length === 0) {
                toast.success('All courses imported successfully');
                setIsImporting(false);
                setShowImportRow(false);
                return;
              }

              try {
                const success = await updateWorksheetCourses(actions);
                if (success) {
                  await worksheetsRefresh();
                  toast.success(
                    `Imported ${actions.length} course${
                      actions.length === 1 ? '' : 's'
                    }`,
                  );
                  setShowImportRow(false);
                }
              } catch (error) {
                toast.error('Failed to import courses. Please try again.');
                console.error('Failed to import courses:', error);
              } finally {
                setIsImporting(false);
              }
            }}
          >
            {isImporting ? 'Importing...' : 'Confirm'}
          </Button>
        </div>
      </div>
    </Collapse>
  );
}

export default ImportRow;
