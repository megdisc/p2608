import { PAGE_NAMES } from '../constants';
import { SCREEN_CONFIGS, getScreenConfigForTab } from '../config';
import { useNavigation } from '../contexts';
import { Tabs } from '../components/ui';
import { OfficeSubtractionPage } from './OfficeSubtractionPage';

export function ScreenOfficeSubtractionPage() {
  const navContext = useNavigation();
  const screenConfig = getScreenConfigForTab(navContext.activeTab) || SCREEN_CONFIGS.SCREEN_OFFICE_SUBTRACTION;
  const displayTitle = screenConfig?.screenName || PAGE_NAMES.SCREEN_OFFICE_SUBTRACTION;

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">{displayTitle}</h2>
        <div className="page-header-actions">
          {screenConfig && (
            <Tabs
              tabs={screenConfig.tabs}
              activeTab="officeSubtraction"
              onChange={navContext.setActiveTab}
            />
          )}
        </div>
      </div>

      <OfficeSubtractionPage />
    </>
  );
}
