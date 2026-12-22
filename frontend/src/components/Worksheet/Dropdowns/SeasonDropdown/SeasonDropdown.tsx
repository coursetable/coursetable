import SeasonDropdownDesktop from './SeasonDropdownDesktop';
import SeasonDropdownMobile from './SeasonDropdownMobile';

function SeasonDropdown({ mobile }: { readonly mobile: boolean }) {
  return mobile ? <SeasonDropdownMobile /> : <SeasonDropdownDesktop />;
}

export default SeasonDropdown;
