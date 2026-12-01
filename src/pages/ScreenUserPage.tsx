import { PAGE_NAMES } from '../constants';
import { getScreenConfigForTab } from '../config';
import { useNavigation } from '../contexts';
import { Tabs } from '../components/ui';

import { ProjectUserPage } from './ProjectUserPage';
import { RecipientCertificatePage } from './RecipientCertificatePage';
import { SupportPlanPage } from './SupportPlanPage';
import { MemberOfficePage } from './MemberOfficePage';
import { MemberSchedulePage } from './MemberSchedulePage';
import { SkillEvaluationPage } from './SkillEvaluationPage';
import { BaseWageAssignmentPage } from './BaseWageAssignmentPage';

export function ScreenUserPage() {
  const navContext = useNavigation();
  const screenConfig = getScreenConfigForTab(navContext.activeTab);
  const displayTitle = screenConfig ? screenConfig.screenName : PAGE_NAMES.SCREEN_USER;

  const renderContent = () => {
    switch (navContext.activeTab) {
      case 'projectUser':
        return <ProjectUserPage />;
      case 'memberRecipientCertificate':
        return <RecipientCertificatePage />;
      case 'memberSupportPlan':
        return <SupportPlanPage />;
      case 'memberOffice':
        return <MemberOfficePage />;
      case 'memberSchedule':
        return <MemberSchedulePage />;
      case 'skillEvaluation':
        return <SkillEvaluationPage />;
      case 'baseWageAssignment':
        return <BaseWageAssignmentPage />;
      default:
        return <ProjectUserPage />;
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">{displayTitle}</h2>
        <div className="page-header-actions">
          {screenConfig && (
            <Tabs tabs={screenConfig.tabs} activeTab={navContext.activeTab} onChange={navContext.setActiveTab} />
          )}
        </div>
      </div>
      
      {renderContent()}
    </>
  );
}
