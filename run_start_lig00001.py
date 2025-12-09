from api.models.admin_model import AdminModel
import pprint
res = AdminModel.start_league('LIG00001')
pp = pprint.PrettyPrinter()
pp.pprint(res)
