// One icon per family of places, so a list of suggestions can be read by shape.
import {
  ApartmentOutlined, BankOutlined, CarOutlined, CoffeeOutlined, CompassOutlined, CreditCardOutlined,
  EnvironmentOutlined, HomeOutlined, MedicineBoxOutlined, PictureOutlined, ReadOutlined, RocketOutlined,
  SafetyOutlined, ShoppingOutlined, SunOutlined, TrophyOutlined,
} from '@ant-design/icons'

const FAMILIES = [
  [MedicineBoxOutlined, 'hospital pharmacy veterinary'],
  [ReadOutlined, 'school university kindergarten library bookshop childcare'],
  [PictureOutlined, 'museum gallery theatre cinema arts_centre casino nightclub venue entertainment artwork'],
  [CoffeeOutlined, 'restaurant cafe fast_food bar food_court ice_cream'],
  [ShoppingOutlined, 'mall supermarket clothing electronics grocery alcohol sports_shop hardware beauty shop marketplace'],
  [CreditCardOutlined, 'bank atm'],
  [RocketOutlined, 'airport heliport'],
  [CarOutlined, 'fuel charging_station bus_station taxi parking ferry_terminal transport_service train_station tram_stop metro auto_shop'],
  [HomeOutlined, 'hotel camp_site village hamlet suburb locality shelter social_facility'],
  [TrophyOutlined, 'gym spa pool sports_centre stadium ice_rink golf marina'],
  [SunOutlined, 'park playground beach viewpoint zoo theme_park aquarium leisure fountain'],
  [SafetyOutlined, 'police fire_station'],
  [BankOutlined, 'courthouse townhall embassy community_centre place_of_worship post_office castle monument ruins manor historic town'],
  [ApartmentOutlined, 'building office coworking neighbourhood quarter city_block'],
  [CompassOutlined, 'lighthouse tower bridge windmill observatory clock information'],
]
const BY_KIND = new Map(FAMILIES.flatMap(([Icon, kinds]) => kinds.split(' ').map((k) => [k, Icon])))

export default function PlaceIcon({ kind, ...rest }) {
  const Icon = BY_KIND.get(kind) || EnvironmentOutlined
  return <Icon aria-hidden {...rest} />
}
