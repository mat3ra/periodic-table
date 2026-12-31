import ELEMENT_BONDS_DATA from "../../element-bonds.json";
import ELEMENT_COLORS_DATA from "../../element-colors.json";
import PERIODIC_TABLE_DATA from "../../periodic-table.json";
// eslint-disable-next-line import/no-cycle
import { ChemicalElement } from "./element";
import { UNITS } from "./units";

/** Numeric property. Unknown values are stored as an empty string. */
type NumericProperty = number | "";

/** Property that can carry a note next to the number, e.g. "14.267 (H-H)". */
type AnnotatedProperty = number | string;

export interface PeriodicTableEntry {
    name: string;
    symbol: string;
    atomic_number: number;
    atomic_mass: number;
    density_g_per_cm3: AnnotatedProperty;
    melting_point_K: NumericProperty;
    boiling_point_K: NumericProperty;
    atomic_radius_pm: NumericProperty;
    covalent_radius_pm: NumericProperty;
    ionic_radius_pm: NumericProperty;
    van_der_Waals_radius_pm: NumericProperty;
    atomic_volume_cm3_per_mol: NumericProperty;
    specific_heat_J_g_mol: AnnotatedProperty;
    fusion_heat_kJ_mol: AnnotatedProperty;
    evaporation_heat_kJ_mol: AnnotatedProperty;
    thermal_conductivity_25C_W_m_K: AnnotatedProperty;
    pauling_negativity: NumericProperty;
    first_ionizing_kJ_mol: AnnotatedProperty;
    oxidation_states: AnnotatedProperty;
    electronic_configuration: string;
    lattice_structure: string;
    lattice_constant_ang: NumericProperty;
}

export interface PeriodicTable {
    [symbol: string]: PeriodicTableEntry;
}

export interface ElementsBond {
    elements: string[];
    energy: { value: NumericProperty; units: string };
    length: { value: number; units: string };
    order?: number;
}

const ELEMENT_BONDS: ElementsBond[] = ELEMENT_BONDS_DATA;
const ELEMENT_COLORS: Record<string, string> = ELEMENT_COLORS_DATA;
const PERIODIC_TABLE = PERIODIC_TABLE_DATA as PeriodicTable;

export { ELEMENT_BONDS };
export { PERIODIC_TABLE };
export { ELEMENT_COLORS };
export { ChemicalElement };
export { UNITS };

/**
 * Returns element electronegativity by symbol.
 * @param symbol {String} element symbol to get electronegativity for.
 * @returns {number}
 */
export function getElectronegativity(symbol: string) {
    const config = PERIODIC_TABLE[symbol];
    return config ? config.pauling_negativity : 0; // return zero if value cannot be accessed by symbol
}

/**
 * Filters the given bondsData array and returns the entries for given elements and order.
 * @param bondsData {Array} an array of bonds data entries
 * @param element1 {String} symbol of the first element
 * @param element2 {String} symbol of the second element
 * @param order {Number} the bond number
 * @returns {Array}
 */
export function filterBondsDataByElementsAndOrder(
    bondsData: ElementsBond[],
    element1: string,
    element2: string,
    order?: number,
): ElementsBond[] {
    return bondsData.filter((b) => {
        return (
            b.elements.sort().toString() === [element1, element2].sort().toString() &&
            (order ? b.order === order : true)
        );
    });
}

/**
 * Converts a radius from picometers to angstroms. Unknown radii are returned as 0.
 */
function convertRadiusToAngstrom(radius: NumericProperty): number {
    return radius === "" ? 0 : radius / 100;
}

/**
 * Returns default bond data for given elements. The sum of covalent radii is used as the default bond length.
 * An unknown covalent radius counts as 0.
 * @param element1 {String} symbol of the first element
 * @param element2 {String} symbol of the second element
 * @param order {Number} the bond number
 * @returns {Object}
 */
export function defaultElementsBondsDataEntry(
    element1: string,
    element2: string,
    order?: number,
): ElementsBond {
    const element1CovalentRadius = convertRadiusToAngstrom(
        PERIODIC_TABLE[element1].covalent_radius_pm,
    );
    const element2CovalentRadius = convertRadiusToAngstrom(
        PERIODIC_TABLE[element2].covalent_radius_pm,
    );
    return {
        elements: [element1, element2],
        energy: {
            value: "",
            units: "eV",
        },
        length: {
            value: element1CovalentRadius + element2CovalentRadius,
            units: "angstrom",
        },
        order,
    };
}

/**
 * Returns bonds data for given elements.
 * @param element1 {String} symbol of the first element
 * @param element2 {String} symbol of the second element
 * @param order {Number} the bond number
 * @returns {Array}
 */
export function getElementsBondsData(
    element1: string,
    element2: string,
    order?: number,
): ElementsBond[] {
    const defaultElementsBondsData = defaultElementsBondsDataEntry(element1, element2, order);
    const bondsData = filterBondsDataByElementsAndOrder(ELEMENT_BONDS, element1, element2, order);
    return bondsData.length ? bondsData : [defaultElementsBondsData];
}

/**
 * Returns the atomic radius for an element based on it's atomic symbol (i.e. 'O' for Oxygen)
 * The atomicRadius returned from PERIODIC_TABLE is in units of picometers (pm).
 * The radius is returned in units of Angstroms. To convert pm to Angstroms, multiply the pm value by 0.01.
 *
 * If the element does not exist inside the PERIODIC_TABLE then the atomicRadius is returned as 1.0.
 * A value of 1.0 is chosen so that if this value is used to set a new lattice size, then the lattice size
 * will not collapse to 0, but will instead have a size of at least 1.0 angstrom.
 *
 * If the element exists but its atomic radius is unknown (e.g. noble gases) then 0 is returned.
 *
 * @param elementSymbol {String}
 * @returns {Number}
 */
export function getElementAtomicRadius(elementSymbol: string): number {
    const config = PERIODIC_TABLE[elementSymbol];
    return config ? convertRadiusToAngstrom(config.atomic_radius_pm) : 1.0;
}

/**
 *
 * @param obj {Object}
 * @param obj.elements {String[]} - List of elements (as symbols)
 * @param obj.properties {String[]} - List of properties
 * @param obj.propertiesMap {Object} - Object mapping property names to custom names (e.g. `{'atomic_radius_pm': 'radius'}`)
 * @param obj.separator {String} - Separator string for the suffix (default: ':')
 * @returns {Object[]} - List of Objects {property_key: property_value}
 * @example
 * getAtomicPropertiesFlat(
 *     ["H", "Na"],
 *     ["atomic_radius_pm", "atomic_number", "pauling_negativity"],
 *     { atomic_radius_pm: "atomic_radius" }
 * );
 * // returns
 * [
 *     { 'atomic_radius:H': 25 },
 *     { 'atomic_radius:Na': 180 },
 *     { 'atomic_number:H': 1 },
 *     { 'atomic_number:Na': 11 },
 *     { 'pauling_negativity:H': 2.2 },
 *     { 'pauling_negativity:Na': 0.93 }
 * ]
 */
export function getAtomicPropertiesFlat({
    elements = [],
    properties = [],
    propertiesMap = {},
    separator = ":",
}: {
    elements?: string[];
    properties?: string[];
    propertiesMap?: Record<string, string>;
    separator?: string;
}): Record<string, string | number>[] {
    const allProperties: Record<string, string | number>[] = [];
    const filteredElems = elements.filter((e) => ChemicalElement.isValidSymbol(e));
    const filteredProps = properties.filter((p) =>
        ChemicalElement.isValidProperty(p),
    ) as (keyof PeriodicTableEntry)[];

    filteredProps.forEach((prop) => {
        // eslint-disable-next-line no-prototype-builtins
        const pName = propertiesMap.hasOwnProperty(prop) ? propertiesMap[prop] : prop;
        filteredElems.forEach((elem) => {
            const key = `${pName}${separator}${elem}`;
            const val = PERIODIC_TABLE[elem][prop];
            if (val !== "") {
                allProperties.push({ [key]: val });
            }
        });
    });
    return allProperties;
}
