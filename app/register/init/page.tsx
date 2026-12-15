import InitRegisterForm from './partials/InitRegisterForm';
import { isSetupTokenRequired } from './lib/setupToken';

export default function Page() {
  return <InitRegisterForm requireSetupToken={isSetupTokenRequired()} />;
}
