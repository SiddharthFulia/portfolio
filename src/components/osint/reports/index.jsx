// Which report belongs to which lookup. A lookup nobody wrote one for yet gets
// its facts as a list.
import Draw from '../../redesign/motion/Draw'
import { IpReport, MyIpReport, OwnerReport, PeeringReport, RangeReport } from './net'
import { DomainReport, MailReport, ScanReport, ThreatReport } from './sites'
import { AgeReport, GenderReport, OriginReport } from './names'
import { BankReport, CardReport, CoinReport, MoneyReport } from './money'
import { BookReport, SlangReport, WikidataReport, WikiReport } from './knowledge'
import { AirReport, PhoneReport, PlaceReport, WeatherReport } from './places'
import { AsteroidReport } from './space'
import { GithubRepoReport, GithubUserReport, PersonReport } from './people'
import { JokeReport, PhotosReport } from './fun'
import { B, Fact, Facts, Lead } from './parts'

const REPORTS = {
  ipwho: IpReport, 'ipapi-lite': IpReport, ipify: MyIpReport, bgpview: OwnerReport, peeringdb: PeeringReport, dnslytics: RangeReport,
  rdap: DomainReport, mxrecords: MailReport, urlscan: ScanReport, otx: ThreatReport,
  genderize: GenderReport, agify: AgeReport, nationalize: OriginReport,
  binlist: CardReport, coingecko: CoinReport, exchangerate: MoneyReport, fdic: BankReport,
  wikipedia: WikiReport, wikidata: WikidataReport, openlibrary: BookReport, urban: SlangReport,
  phone: PhoneReport, nominatim: PlaceReport, 'open-meteo': WeatherReport, waqi: AirReport, 'nasa-neo': AsteroidReport,
  'github-user': GithubUserReport, 'github-repo': GithubRepoReport,
  picsum: PhotosReport, randomuser: PersonReport, joke: JokeReport,
}

const said = (key) => key.replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase())
function PlainReport({ data, tool }) {
  const one = Array.isArray(data) ? data[0] : data
  const facts = Object.entries(one && typeof one === 'object' ? one : { answer: one }).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v) && v !== '').slice(0, 24)
  return (
    <>
      <Lead><B>{tool.title}</B> answered{Array.isArray(data) && <> with <B>{data.length}</B> {data.length === 1 ? 'entry' : 'entries'}</>}.</Lead>
      <Facts>{facts.map(([k, v]) => <Fact key={k} label={said(k)}>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</Fact>)}</Facts>
    </>
  )
}

/** The answer of one lookup as a finished page. `brief`: one of several on a page. */
export default function Report({ tool, inputs, answer, brief = false }) {
  const Body = REPORTS[tool.id] || PlainReport
  return (
    <Draw on={answer.at}>
      <div className={brief ? 'space-y-8' : 'space-y-10 sm:space-y-12'} style={{ '--hue': tool.hue }}>
        <Body tool={tool} inputs={inputs} data={answer.data} brief={brief} />
      </div>
    </Draw>
  )
}
