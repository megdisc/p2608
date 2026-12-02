import { PAGE_NAMES } from '../constants';
import { getScreenConfigForTab } from '../config';
import { useNavigation } from '../contexts';
import { Tabs, PaginationEnabledContext } from '../components/ui';

import { ServiceTypePage } from './ServiceTypePage';
import { BaseRewardItemPage } from './BaseRewardItemPage';
import { QualificationPage } from './QualificationPage';
import { StaffRoleMasterPage } from './StaffRoleMasterPage';
import { RewardItemPage } from './RewardItemPage';
import { RegionalGradeRatePage } from './RegionalGradeRatePage';
import { RegionalGradeLocationPage } from './RegionalGradeLocationPage';
import { CapacityTierPage } from './CapacityTierPage';
import { StaffingRatioTierPage } from './StaffingRatioTierPage';
import { WageAchievementTierPage } from './WageAchievementTierPage';

export function ScreenWelfarePage() {
  const navContext = useNavigation();
  const activeTab = navContext.activeTab === 'screenWelfare' ? 'baseReward' : navContext.activeTab;
  const screenConfig = getScreenConfigForTab(activeTab);
  const displayTitle = screenConfig ? screenConfig.screenName : PAGE_NAMES.SCREEN_WELFARE;

  const renderContent = () => {
    switch (activeTab) {
      case 'serviceType':
        return <ServiceTypePage />;
      case 'capacityTier':
        return <CapacityTierPage />;
      case 'staffingRatioTier':
        return <StaffingRatioTierPage />;
      case 'wageAchievementTier':
        return <WageAchievementTierPage />;
      case 'baseReward':
        return <BaseRewardItemPage />;
      case 'rewardItem':
        return <RewardItemPage />;
      case 'qualification':
        return <QualificationPage />;
      case 'staffRole':
        return <StaffRoleMasterPage />;
      case 'regionalGradeRate':
        return <RegionalGradeRatePage />;
      case 'regionalGradeLocation':
      case 'regionalGrade': // 後方互換性
        return <RegionalGradeLocationPage />;
      default:
        return <BaseRewardItemPage />;
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">{displayTitle}</h2>
        <div className="page-header-actions">
          {screenConfig && (
            <Tabs tabs={screenConfig.tabs} activeTab={activeTab} onChange={navContext.setActiveTab} />
          )}
        </div>
      </div>
      
      {/* 制度画面はマスタ件数が限られるためページネーション無効（全件表示） */}
      <PaginationEnabledContext.Provider value={false}>
        {renderContent()}
      </PaginationEnabledContext.Provider>
    </>
  );
}
