import { lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LuxeLoader } from '../components/loaders'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { ModuleHero } from '../components/science/ModuleShell'

// Slug → lazy component. `food` is the canonical slug; `foodish` is an older
// address of the same page.
const COMPONENTS = {
  pokedex:   lazy(() => import('../components/explore/Pokedex')),
  rickmorty: lazy(() => import('../components/explore/RickMorty')),
  launches:  lazy(() => import('../components/explore/SpaceLaunches')),
  mtg:       lazy(() => import('../components/explore/MTGCards')),
  memes:     lazy(() => import('../components/explore/MemeGenerator')),
  food:      lazy(() => import('../components/explore/FoodGallery')),
  foodish:   lazy(() => import('../components/explore/FoodGallery')),
  dogs:      lazy(() => import('../components/explore/DogExplorer')),
  countries: lazy(() => import('../components/explore/CountryExplorer')),
  quotes:    lazy(() => import('../components/explore/QuoteWall')),
}

// `hue` mirrors the card hue each module has on the /explore hub grid.
const FOOD = { title: 'Recipe *gallery*', hue: 'var(--cat-tool)', info: 'Dishes from many kitchens, each with its ingredients, the steps and often a video.' }
const META = {
  pokedex:   { title: 'The *Pokedex*', hue: 'var(--cat-tool)', info: 'The first 386, from Bulbasaur to Deoxys.' },
  rickmorty: { title: 'Rick & *Morty*', hue: 'var(--cat-game)', info: 'Every character of the show, and where they were last seen.' },
  launches:  { title: 'Space *launches*', hue: 'var(--cat-eng)', info: 'Every rocket that is about to fly, from every launch site on Earth.' },
  mtg:       { title: 'Magic *cards*', hue: 'var(--cat-ai)', info: 'Draw a hand at random, or look for a card by its name, its type or the words on it.' },
  memes:     { title: 'Meme *generator*', hue: 'var(--cat-ai)', info: 'Type on a picture and take it with you. Your words never leave this browser.' },
  food:      FOOD,
  foodish:   FOOD,
  dogs:      { title: 'Dog *explorer*', hue: 'var(--cat-ai)', info: 'Photos of more than a hundred breeds, sent in by the people who live with them.' },
  countries: { title: 'World *countries*', hue: 'var(--cat-game)', info: 'Touch the map to land somewhere, then walk from neighbour to neighbour.' },
  quotes:    { title: 'Quote *wall*', hue: 'var(--cat-eng)', info: 'Lines worth keeping. The ones you mark with a heart stay in this browser.' },
}

const ExploreModule = () => {
  const { module } = useParams()
  const Component = COMPONENTS[module]
  const meta = META[module]

  if (!Component || !meta) {
    return (
      <div className="data-page flex min-h-screen flex-col items-center justify-center gap-6 bg-bg px-6 text-center text-ink-1">
        <h1 className="text-[2.25rem] font-semibold leading-tight tracking-tight">There is nothing <span className="serif-accent text-grad">here</span></h1>
        <Link to="/explore" className="inline-flex min-h-[48px] items-center rounded-full bg-accent px-6 text-base font-semibold text-accent-ink transition-opacity hover:opacity-90">Back to Explore</Link>
      </div>
    )
  }

  return (
    <div className="data-page relative isolate min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={[meta.hue, 'var(--accent)']} />
      <div className="mx-auto max-w-container px-5 pb-24 pt-24 sm:px-6 sm:pt-[6.5rem]">
        <ModuleHero key={module} title={meta.title} subtitle={meta.info} live={false} to="/explore" back="All modules" />
        <div className="mt-8 sm:mt-10">
          <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><LuxeLoader variant="osint" size="md" label="Opening" /></div>}><Component /></Suspense>
        </div>
      </div>
    </div>
  )
}

export default ExploreModule
